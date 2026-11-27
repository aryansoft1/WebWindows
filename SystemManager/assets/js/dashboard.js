(function () {
  "use strict";
  const el = id => document.getElementById(id);
  function renderList(id, items, emptyMessage) {
    const list = el(id);
    list.replaceChildren();
    if (!items.length) items = [emptyMessage];
    items.forEach(item => {
      const li = document.createElement("li");
      li.textContent = item;
      list.appendChild(li);
    });
  }
  function renderFileTotal(stats) {
    const value = el("kpi-files");
    const note = el("kpi-files-note");
    // “不可用”会让管理员以为整个统计坏了。目录读不到时给出具体原因，
    // 读得到但有子目录被跳过时给出近似值并说明，不再只丢一个词。
    if (stats.filesTotal === null || stats.filesTotal === undefined) {
      value.textContent = "—";
      value.classList.remove("is-partial");
      note.textContent = stats.filesTotalReason || "主节点资料目录不可用。";
      return `主节点资料目录不可用（${stats.filesTotalReason || "原因未说明"}），其余统计已更新。`;
    }
    const partial = stats.filesTotalPartial === true;
    value.textContent = partial ? `≈ ${stats.filesTotal}` : String(stats.filesTotal);
    value.classList.toggle("is-partial", partial);
    const parts = [];
    if (stats.filesTotalNote) parts.push(stats.filesTotalNote);
    if (partial) parts.push(stats.filesTotalReason || "部分目录不可读，数字可能偏小。");
    note.textContent = parts.join(" · ");
    return partial ? "统计已更新（主节点资料为近似值）。" : "统计已更新。";
  }
  async function load() {
    try {
      const stats = await window.WebWindowsAdminSecurity.read("/admin_api/dashboardStats.asp").then(r => r.json());
      el("kpi-users").textContent = stats.usersTotal;
      el("kpi-feedback").textContent = stats.feedbackPending;
      el("dc-running").textContent = stats.datacenters.enabled;
      el("dc-disabled").textContent = stats.datacenters.disabled;
      el("dc-unhealthy").textContent = stats.datacenters.unhealthy;
      renderList("recentActivities", stats.recentActivities.map(item => `${item.time} · ${item.action}`), "暂无管理活动记录");
      renderList("systemTips", stats.systemTips, "目前没有需要处理的系统提示");
      el("dashboardStatus").textContent = renderFileTotal(stats);
    } catch (error) {
      el("dashboardStatus").textContent = `统计加载失败：${error.message}`;
      el("kpi-files").textContent = "—";
      el("kpi-files-note").textContent = "统计加载失败，未取到主节点资料数量。";
      renderList("recentActivities", [], "活动暂不可用");
      renderList("systemTips", [], "系统提示暂不可用");
    }
  }
  load();
})();
