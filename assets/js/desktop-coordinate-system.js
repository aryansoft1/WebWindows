(function (global) {
  'use strict';

  if (global.WebWindowsCoordinates) return;

  function bodyScale() {
    const body = global.document?.body;
    if (!body) return 1;
    const zoom = Number.parseFloat(global.getComputedStyle(body).zoom);
    return Number.isFinite(zoom) && zoom > 0 ? zoom : 1;
  }

  function scaleFor(element) {
    const body = global.document?.body;
    return body && element && (element === body || body.contains(element)) ? bodyScale() : 1;
  }

  function clientPoint(event) {
    const source = event?.changedTouches?.[0] || event?.touches?.[0] || event;
    let x = Number(source?.clientX);
    let y = Number(source?.clientY);
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      x = Number(source?.pageX);
      y = Number(source?.pageY);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return { x: 0, y: 0 };
      x -= global.scrollX || 0;
      y -= global.scrollY || 0;
    }
    return { x, y };
  }

  function point(event, element = global.document?.body) {
    const explicit = event?.webwindowsLayoutPoint;
    if (explicit && Number.isFinite(explicit.x) && Number.isFinite(explicit.y)) {
      return { x: explicit.x, y: explicit.y };
    }
    const raw = clientPoint(event);
    const scale = scaleFor(element);
    return { x: raw.x / scale, y: raw.y / scale };
  }

  function rect(element) {
    if (!element?.getBoundingClientRect) return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
    const value = element.getBoundingClientRect();
    const scale = scaleFor(element);
    return {
      left: value.left / scale,
      top: value.top / scale,
      right: value.right / scale,
      bottom: value.bottom / scale,
      width: value.width / scale,
      height: value.height / scale,
    };
  }

  function localPoint(event, element, includeScroll = true) {
    const at = point(event, element);
    const bounds = rect(element);
    return {
      x: at.x - bounds.left + (includeScroll ? element?.scrollLeft || 0 : 0),
      y: at.y - bounds.top + (includeScroll ? element?.scrollTop || 0 : 0),
    };
  }

  function relativeRect(element, container, includeScroll = true) {
    const item = rect(element);
    const parent = rect(container);
    const scrollX = includeScroll ? container?.scrollLeft || 0 : 0;
    const scrollY = includeScroll ? container?.scrollTop || 0 : 0;
    const left = item.left - parent.left + scrollX;
    const top = item.top - parent.top + scrollY;
    return {
      left,
      top,
      right: left + item.width,
      bottom: top + item.height,
      width: item.width,
      height: item.height,
    };
  }

  function viewport(element = global.document?.body) {
    const scale = scaleFor(element);
    const visual = global.visualViewport;
    return {
      width: (visual?.width || global.innerWidth || 0) / scale,
      height: (visual?.height || global.innerHeight || 0) / scale,
    };
  }

  global.WebWindowsCoordinates = Object.freeze({
    scale: bodyScale,
    scaleFor,
    clientPoint,
    point,
    rect,
    localPoint,
    relativeRect,
    viewport,
  });
})(window);
