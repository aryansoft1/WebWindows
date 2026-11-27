// WebWindows Remote Center - RTCPeerConnection transport (phase 1).
//
// Responsibilities are deliberately narrow: peer connection lifecycle, ICE
// configuration, one reliable data channel, connection state reporting and
// deterministic cleanup. Signaling transport, capture and input semantics live in
// the SDK and the adapter.
//
// The media offerer is the controlled side (it owns the capture stream). The
// controller answers and receives the data channel created by the offerer.
(function installWebWindowsRemoteTransport(global) {
  "use strict";

  if (global.WebWindows?.remoteTransport?.version === 1) return;

  var DATA_CHANNEL_LABEL = "ww-remote-ctl";
  var MAX_MESSAGE_BYTES = 65536;
  var MAX_PENDING_CANDIDATES = 64;

  function createTransport(options) {
    var settings = options || {};
    if (typeof global.RTCPeerConnection !== "function") {
      var unsupported = new Error("当前浏览器不支持 WebRTC，无法建立远程传输。");
      unsupported.code = "WEBRTC_UNSUPPORTED";
      throw unsupported;
    }
    if (typeof settings.sendSignal !== "function") {
      var badOptions = new Error("RemoteTransport 缺少信令发送器。");
      badOptions.code = "TRANSPORT_INVALID";
      throw badOptions;
    }

    var role = settings.role === "target" ? "target" : "requester";
    var sessionId = String(settings.sessionId || "");
    var pendingCandidates = [];
    var channel = null;
    var closed = false;
    var localStream = null;
    var sendSequence = 0;

    var peer = new global.RTCPeerConnection({
      iceServers: Array.isArray(settings.iceServers) && settings.iceServers.length
        ? settings.iceServers
        : [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }],
      bundlePolicy: "max-bundle",
      rtcpMuxPolicy: "require"
    });

    function report(state, detail) {
      if (typeof settings.onState === "function") {
        settings.onState({ state: state, role: role, sessionId: sessionId, detail: detail || "" });
      }
    }

    function bindChannel(dc) {
      channel = dc;
      dc.binaryType = "arraybuffer";
      dc.onopen = function () {
        report("data-open");
        if (typeof settings.onDataOpen === "function") settings.onDataOpen();
      };
      dc.onclose = function () {
        report("data-closed");
      };
      dc.onerror = function () {
        report("data-error");
      };
      dc.onmessage = function (event) {
        var raw = typeof event.data === "string" ? event.data : "";
        if (!raw || raw.length > MAX_MESSAGE_BYTES) {
          report("data-rejected", "oversized");
          return;
        }
        var parsed;
        try {
          parsed = JSON.parse(raw);
        } catch (_) {
          report("data-rejected", "malformed");
          return;
        }
        if (typeof settings.onData === "function") settings.onData(parsed);
      };
    }

    peer.onicecandidate = function (event) {
      if (closed || !event.candidate) return;
      try {
        settings.sendSignal({ kind: "ice", payload: JSON.stringify(event.candidate) });
      } catch (_) {
        // A failed trickle candidate is recoverable: full ICE restarts on the
        // next reconnect, so this must not tear the session down.
      }
    };

    peer.onconnectionstatechange = function () {
      report(peer.connectionState);
    };

    peer.oniceconnectionstatechange = function () {
      if (peer.iceConnectionState === "failed") report("failed", "ice");
    };

    peer.ontrack = function (event) {
      if (typeof settings.onTrack === "function") settings.onTrack(event.streams[0] || null, event.track);
    };

    peer.ondatachannel = function (event) {
      if (role === "requester" && !channel) bindChannel(event.channel);
    };

    async function flushCandidates() {
      while (pendingCandidates.length) {
        var candidate = pendingCandidates.shift();
        try {
          await peer.addIceCandidate(candidate);
        } catch (_) {
          // Stale candidates are expected during trickle; keep draining.
        }
      }
    }

    async function start() {
      if (role !== "target") return { ok: true, waiting: true };
      if (localStream) {
        localStream.getTracks().forEach(function (track) {
          peer.addTrack(track, localStream);
        });
      }
      bindChannel(peer.createDataChannel(DATA_CHANNEL_LABEL, { ordered: true }));
      var offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      await settings.sendSignal({ kind: "offer", payload: JSON.stringify(peer.localDescription) });
      report("offer-sent");
      return { ok: true };
    }

    async function handleSignal(message) {
      if (closed || !message) return { ok: false, reason: "closed" };
      var kind = String(message.kind || "");
      var payload = String(message.payload || "");

      if (kind === "ice") {
        var candidate;
        try {
          candidate = JSON.parse(payload);
        } catch (_) {
          return { ok: false, reason: "malformed-candidate" };
        }
        if (peer.remoteDescription && peer.remoteDescription.type) {
          try {
            await peer.addIceCandidate(candidate);
          } catch (_) {
            return { ok: false, reason: "add-candidate-failed" };
          }
        } else if (pendingCandidates.length < MAX_PENDING_CANDIDATES) {
          pendingCandidates.push(candidate);
        }
        return { ok: true };
      }

      if (kind === "offer") {
        if (role !== "requester") return { ok: false, reason: "role-mismatch" };
        var offerDescription = JSON.parse(payload);
        await peer.setRemoteDescription(offerDescription);
        await flushCandidates();
        var answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);
        await settings.sendSignal({ kind: "answer", payload: JSON.stringify(peer.localDescription) });
        report("answer-sent");
        return { ok: true };
      }

      if (kind === "answer") {
        if (role !== "target") return { ok: false, reason: "role-mismatch" };
        await peer.setRemoteDescription(JSON.parse(payload));
        await flushCandidates();
        report("answer-applied");
        return { ok: true };
      }

      if (kind === "bye") {
        close("peer-bye");
        return { ok: true };
      }

      return { ok: false, reason: "unknown-kind" };
    }

    function sendData(message) {
      if (closed || !channel || channel.readyState !== "open") return false;
      var serialized;
      try {
        serialized = JSON.stringify(message);
      } catch (_) {
        return false;
      }
      if (serialized.length > MAX_MESSAGE_BYTES) return false;
      try {
        channel.send(serialized);
        return true;
      } catch (_) {
        return false;
      }
    }

    function nextSequence() {
      sendSequence += 1;
      return sendSequence;
    }

    function close(reason) {
      if (closed) return;
      closed = true;
      pendingCandidates = [];
      try {
        if (channel) channel.close();
      } catch (_) {
        // ignore
      }
      try {
        peer.getSenders().forEach(function (sender) {
          try {
            if (sender.track) sender.track.stop();
          } catch (_) {
            // ignore
          }
        });
      } catch (_) {
        // ignore
      }
      try {
        peer.close();
      } catch (_) {
        // ignore
      }
      channel = null;
      report("closed", reason || "");
    }

    return Object.freeze({
      role: role,
      sessionId: sessionId,
      start: start,
      handleSignal: handleSignal,
      sendData: sendData,
      nextSequence: nextSequence,
      setStream: function setStream(stream) {
        localStream = stream || null;
      },
      getChannelState: function getChannelState() {
        return {
          peerState: peer.connectionState,
          iceState: peer.iceConnectionState,
          channelState: channel ? channel.readyState : "none",
          closed: closed
        };
      },
      close: close
    });
  }

  global.WebWindows = global.WebWindows || {};
  global.WebWindows.remoteTransport = Object.freeze({
    version: 1,
    dataChannelLabel: DATA_CHANNEL_LABEL,
    maxMessageBytes: MAX_MESSAGE_BYTES,
    create: createTransport
  });
})(typeof window !== "undefined" ? window : globalThis);
