import { icon } from "./icons.js";
import { money, pipelineStages, sourceBreakdown } from "./data.js";
import { store } from "./store.js";

const ui = { page: "overview", selectedLeadId: null, leadFilter: "Tất cả", sourceFilter: "Tất cả nguồn", ownerFilter: "Tất cả nhân viên", search: "", taskFilter: "Tất cả", modal: null, toast: "" };
const pageNames = { overview: "Tổng quan", leads: "Danh sách leads", pipeline: "Pipeline", tasks: "Công việc", reports: "Báo cáo" };
const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const initials = (name) => name.split(" ").slice(-2).map((word) => word[0]).join("").toUpperCase();
const formatTime = (iso) => new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
const formatDate = (iso, options = { day: "2-digit", month: "2-digit" }) => new Intl.DateTimeFormat("vi-VN", options).format(new Date(iso));
const isToday = (iso) => new Date(iso).toDateString() === new Date().toDateString();
const isPast = (iso) => new Date(iso).getTime() < Date.now();
const stageClass = (value) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replaceAll("đ", "d").toLowerCase().replaceAll(" ", "-");
const avatar = (name, tone = "lavender", size = "") => `<span class="avatar ${tone} ${size}">${escapeHtml(initials(name))}</span>`;
const ownerTone = (initial) => ({ AN: "lavender", HT: "mint", LL: "peach", ML: "blue" })[initial] || "lavender";
const noBreak = (value) => escapeHtml(value).replaceAll(" ", "&nbsp;");

function getViewModel() {
  const { leads, tasks } = store.getState();
  const newLeads = leads.filter((lead) => lead.stage === "Lead mới").length;
  const overdue = tasks.filter((task) => !task.done && isPast(task.due)).length;
  const priorities = [...leads].filter((lead) => lead.stage !== "Thắng" && lead.stage !== "Thua").sort((a, b) => b.score - a.score).slice(0, 3);
  return { leads, tasks, newLeads, overdue, priorities };
}

function navItem(id, label, glyph, active) {
  return `<button class="nav-item ${active ? "active" : ""}" data-nav="${id}">${icon(glyph, 18)}<span>${label}</span>${id === "leads" ? `<span class="nav-count">${store.getState().leads.length}</span>` : ""}</button>`;
}

function shell(content) {
  const page = ui.page === "detail" ? "Hồ sơ lead" : pageNames[ui.page];
  return `<div class="app-shell">
    <aside class="sidebar" id="sidebar">
      <a class="brand" href="#overview" data-nav="overview"><span class="brand-mark"><span></span><span></span><span></span></span><span class="brand-name">astriqa<span>.</span></span><span class="brand-tag">CRM</span></a>
      <div class="workspace-switch"><span class="workspace-glyph">AP</span><span class="workspace-copy"><strong>An Phú Group</strong><small>Không gian làm việc</small></span>${icon("down", 14)}</div>
      <div class="sidebar-label">WORKSPACE</div>
      <nav class="primary-nav" aria-label="Điều hướng chính">
        ${navItem("overview", "Tổng quan", "grid", ui.page === "overview")}
        ${navItem("leads", "Leads", "users", ui.page === "leads" || ui.page === "detail")}
        ${navItem("pipeline", "Pipeline", "chart", ui.page === "pipeline")}
        ${navItem("tasks", "Công việc", "check", ui.page === "tasks")}
        ${navItem("reports", "Báo cáo", "sparkline", ui.page === "reports")}
      </nav>
      <div class="sidebar-label second-label">DANH SÁCH</div>
      <button class="list-link" data-action="filter-industry"><span class="list-dot dot-violet"></span>Tự động hóa<span class="list-count">12</span></button>
      <button class="list-link" data-action="filter-industry"><span class="list-dot dot-amber"></span>Sự kiện<span class="list-count">08</span></button>
      <button class="list-link" data-action="filter-industry"><span class="list-dot dot-teal"></span>Xây dựng<span class="list-count">06</span></button>
      <button class="add-list" data-action="new-segment">${icon("plus", 15)} Thêm bộ lọc</button>
      <div class="sidebar-spacer"></div>
      <div class="ai-usage"><div class="ai-usage-title">${icon("spark", 15)} AI Assistant <span class="ai-live">LIVE</span></div><p>Trợ lý đang theo dõi lead và nhắc bạn đúng lúc.</p><div class="usage-row"><span>Tháng này</span><strong>68% <i></i></strong></div><div class="usage-track"><span></span></div></div>
      <button class="profile-menu" data-action="profile"><span class="profile-avatar">AN</span><span><strong>An Nguyễn</strong><small>Quản trị viên</small></span>${icon("more", 19)}</button>
    </aside>
    <main class="main-area">
      <header class="topbar">
        <button class="mobile-menu" aria-label="Mở menu" data-action="toggle-sidebar">${icon("grid", 19)}</button>
        <div class="breadcrumbs"><span>Không gian làm việc</span>${icon("chevron", 14)}<strong>${page}</strong></div>
        <div class="topbar-actions"><label class="global-search">${icon("search", 17)}<input type="search" data-global-search placeholder="Tìm lead, công việc..." value="${escapeHtml(ui.search)}"><kbd>⌘ K</kbd></label><button class="icon-button notification-button" data-action="notifications" aria-label="Thông báo">${icon("bell", 18)}<i></i></button><button class="top-avatar" data-action="profile">AN</button></div>
      </header>
      <section class="page-content">${content}</section>
    </main>
  </div><input type="file" id="csv-input" accept=".csv,text/csv" hidden><div id="toast-root" aria-live="polite"></div><div id="modal-root">${renderModal()}</div>`;
}

function pageHeader(eyebrow, title, description, actions = "") {
  return `<div class="page-heading"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p>${description}</p></div><div class="heading-actions">${actions}</div></div>`;
}

function button(label, action, variant = "primary", glyph = "") {
  return `<button class="button ${variant}" data-action="${action}">${glyph ? icon(glyph, 16) : ""}<span>${label}</span></button>`;
}

function statCard({ label, value, delta, iconName, tint, note, down = false }) {
  return `<article class="stat-card"><div class="stat-top"><span>${label}</span><span class="stat-icon ${tint}">${icon(iconName, 17)}</span></div><div class="stat-value">${value}</div><div class="stat-foot"><span class="delta ${down ? "delta-warn" : ""}">${icon(down ? "arrow" : "sparkline", 13)}${delta}</span><span>${note}</span></div></article>`;
}

function renderOverview() {
  const vm = getViewModel();
  const todayLabel = new Intl.DateTimeFormat("vi-VN", { weekday: "long", day: "numeric", month: "long" }).format(new Date()).toLocaleUpperCase("vi");
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Chào buổi sáng" : hour < 18 ? "Chào buổi chiều" : "Chào buổi tối";
  const outstanding = vm.tasks.filter((task) => !task.done).sort((a, b) => new Date(a.due) - new Date(b.due)).slice(0, 4);
  const open = vm.leads.filter((lead) => !["Thắng", "Thua"].includes(lead.stage));
  const stageCounts = pipelineStages.slice(0, 5).map((stage) => ({ stage, count: open.filter((lead) => lead.stage === stage).length }));
  const maxStage = Math.max(1, ...stageCounts.map((item) => item.count));
  return `${pageHeader(`${todayLabel} · CẬP NHẬT TRỰC TIẾP`, `${greeting}, An <span class="wave">✦</span>`, "Hôm nay đội mình có <strong>${vm.tasks.filter((task) => !task.done && isToday(task.due)).length} việc cần làm</strong>. Bắt đầu với những lead cần bạn nhất nhé.", `${button("Thêm lead mới", "add-lead", "primary", "plus")}`)}
    <div class="stats-grid">${statCard({ label: "Tổng lead", value: money(vm.leads.length + 120), delta: "+12,8%", iconName: "users", tint: "tint-purple", note: "so với tháng trước" })}${statCard({ label: "Lead mới tuần này", value: String(vm.newLeads + 17).padStart(2, "0"), delta: "+8 lead", iconName: "spark", tint: "tint-blue", note: "so với tuần trước" })}${statCard({ label: "Tỷ lệ chuyển đổi", value: "24,8%", delta: "+3,2%", iconName: "chart", tint: "tint-green", note: "đang tăng tốt" })}${statCard({ label: "Giá trị cơ hội", value: "4,86 tỷ", delta: "−4,6%", iconName: "building", tint: "tint-orange", note: "so với tháng trước", down: true })}</div>
    <section class="priority-banner"><div class="priority-orb">${icon("spark", 22)}</div><div class="priority-copy"><div class="priority-eyebrow">ASTRIQA AI · GỢI Ý ƯU TIÊN</div><h2>${vm.priorities.length} lead nên được ưu tiên liên hệ hôm nay</h2><p>${vm.priorities[0]?.name || "Lead tiềm năng"} vừa để lại nhu cầu và có thời gian ra quyết định gần. Phản hồi sớm sẽ giúp bạn tăng cơ hội kết nối.</p><div class="evidence-chips"><span>${icon("clock", 13)} Mới trong 24 giờ</span><span>${icon("flame", 13)} Mức độ quan tâm cao</span><span>${icon("check", 13)} Nguồn đã xác minh</span></div></div><button class="priority-cta" data-action="view-priorities">Xem danh sách ưu tiên ${icon("chevron", 15)}</button><div class="banner-star star-one">✳</div><div class="banner-star star-two">✦</div></section>
    <div class="dashboard-grid"><section class="panel task-panel"><div class="panel-heading"><div><h2>Việc cần làm</h2><p>Đừng để khách hàng phải chờ lâu</p></div><button class="text-action" data-nav="tasks">Xem tất cả ${icon("chevron", 14)}</button></div><div class="task-list">${outstanding.map((task) => taskRow(task, vm.leads)).join("")}</div><button class="add-task-link" data-action="add-task">${icon("plus", 15)} Tạo tác vụ mới</button></section>
    <section class="panel pipeline-panel"><div class="panel-heading"><div><h2>Pipeline bán hàng</h2><p>Tiến độ lead trong phễu</p></div><button class="more-button" data-action="pipeline-menu" aria-label="Tuỳ chọn">${icon("more", 18)}</button></div><div class="pipeline-summary"><strong>${open.length + 42}</strong><span>lead đang mở</span><div class="mini-spark"><svg viewBox="0 0 100 36" preserveAspectRatio="none"><path d="M0 26 C10 26 12 20 20 23 S30 28 38 17 S48 22 57 13 S68 20 76 10 S88 18 100 3"/></svg></div></div><div class="pipeline-bars">${stageCounts.map((item, index) => `<div class="pipeline-bar-row"><div class="bar-label"><span>${item.stage}</span><strong>${item.count + [12, 8, 5, 3, 2][index]}</strong></div><div class="bar-track"><i class="bar-fill stage-${index}" style="width:${Math.max(16, (item.count + [12, 8, 5, 3, 2][index]) / (maxStage + 12) * 100)}%"></i></div></div>`).join("")}</div><button class="pipeline-link" data-nav="pipeline">Mở pipeline đầy đủ ${icon("arrow", 14)}</button></section></div>
    <div class="bottom-grid"><section class="panel focus-panel"><div class="panel-heading"><div><h2>Lead cần chú ý</h2><p>AI phát hiện dựa trên hành vi và thời gian phản hồi</p></div><button class="text-action" data-nav="leads">Tất cả lead ${icon("chevron", 14)}</button></div><div class="attention-list">${vm.priorities.map((lead, i) => `<button class="attention-item" data-lead="${lead.id}"><span class="attention-rank rank-${i + 1}">0${i + 1}</span>${avatar(lead.company, ownerTone(lead.ownerInitials), "company-avatar")}<span class="attention-name"><strong>${escapeHtml(lead.company)}</strong><small>${escapeHtml(lead.need)}</small></span><span class="score-pill">${icon("flame", 12)} ${lead.score}</span><span class="attention-chevron">${icon("chevron", 15)}</span></button>`).join("")}</div></section>
    <section class="panel source-panel"><div class="panel-heading"><div><h2>Nguồn lead hiệu quả</h2><p>Lead mới trong 30 ngày</p></div><button class="period-select" data-action="period">30 ngày ${icon("down", 13)}</button></div><div class="source-total"><strong>111</strong><span>lead thu được</span><span class="delta">${icon("arrow", 13)} +14,2%</span></div><div class="source-chart"><div class="donut"><div class="donut-inner"><strong>111</strong><span>LEADS</span></div></div><div class="source-legend">${sourceBreakdown.map((item) => `<div class="legend-line"><i style="--legend:${item.color}"></i><span>${item.name}</span><strong>${item.count}</strong><small>${item.percent}%</small></div>`).join("")}</div></div></section></div>`;
}

function stageBadge(stage) { return `<span class="stage-badge stage-${stageClass(stage)}"><i></i>${escapeHtml(stage)}</span>`; }
function verifyBadge(status) { return `<span class="verify-badge ${status === "Đã xác minh" ? "verified" : "needs-check"}"><i></i>${escapeHtml(status)}</span>`; }

function leadTable(leads, compact = false) {
  if (!leads.length) return `<div class="empty-state"><span class="empty-icon">${icon("search", 20)}</span><strong>Chưa tìm thấy lead phù hợp</strong><p>Thử đổi từ khóa hoặc bộ lọc của bạn.</p></div>`;
  return `<div class="table-scroll"><table class="lead-table ${compact ? "compact" : ""}"><thead><tr><th><input type="checkbox" aria-label="Chọn tất cả"></th><th>TÊN / DOANH NGHIỆP</th><th>NGUỒN</th><th>TRẠNG THÁI</th><th>ĐIỂM AI</th><th>NGƯỜI PHỤ TRÁCH</th><th>HÀNH ĐỘNG TIẾP</th><th></th></tr></thead><tbody>${leads.map((lead) => `<tr><td><input type="checkbox" aria-label="Chọn ${escapeHtml(lead.name)}"></td><td><button class="table-person" data-lead="${lead.id}">${avatar(lead.company, ownerTone(lead.ownerInitials), "company-avatar")}<span><strong>${escapeHtml(lead.name)}</strong><small>${escapeHtml(lead.company)}</small></span></button></td><td><span class="source-label"><i class="source-mark mark-${lead.source.toLowerCase().replaceAll(" ", "-")}"></i>${escapeHtml(lead.source)}</span></td><td>${stageBadge(lead.stage)}</td><td><span class="ai-score ${lead.score >= 80 ? "high" : lead.score >= 65 ? "medium" : "low"}">${icon("spark", 12)} ${lead.score}</span></td><td><span class="owner-cell">${avatar(lead.owner, ownerTone(lead.ownerInitials), "tiny-avatar")} ${escapeHtml(lead.owner)}</span></td><td><span class="next-action"><strong>${escapeHtml(lead.nextAction)}</strong><small>${isPast(lead.nextAt) ? "Quá hạn" : isToday(lead.nextAt) ? formatTime(lead.nextAt) + " hôm nay" : formatDate(lead.nextAt)}</small></span></td><td><button class="row-more" data-action="lead-menu" data-id="${lead.id}" aria-label="Tuỳ chọn">${icon("more", 18)}</button></td></tr>`).join("")}</tbody></table></div>`;
}

function renderLeads() {
  const { leads } = store.getState();
  const q = ui.search.toLocaleLowerCase("vi");
  let filtered = leads.filter((lead) => [lead.name, lead.company, lead.email, lead.industry, lead.source].join(" ").toLocaleLowerCase("vi").includes(q));
  if (ui.leadFilter === "Cần xác minh") filtered = filtered.filter((lead) => lead.verified === "Cần kiểm tra");
  else if (ui.leadFilter === "Ưu tiên AI") filtered = filtered.filter((lead) => lead.score >= 80);
  else if (ui.leadFilter !== "Tất cả") filtered = filtered.filter((lead) => lead.stage === ui.leadFilter);
  if (ui.sourceFilter !== "Tất cả nguồn") filtered = filtered.filter((lead) => lead.source === ui.sourceFilter);
  if (ui.ownerFilter !== "Tất cả nhân viên") filtered = filtered.filter((lead) => lead.owner === ui.ownerFilter);
  const filters = ["Tất cả", "Lead mới", "Đã liên hệ", "Đang tư vấn", "Cần xác minh", "Ưu tiên AI"];
  return `${pageHeader("CRM WORKSPACE", "Danh sách leads", "Quản lý tập trung, theo dõi đúng người và luôn biết bước tiếp theo.", `${button("Nhập dữ liệu", "import-leads", "secondary", "upload")}${button("Thêm lead", "add-lead", "primary", "plus")}`)}
    <div class="lead-summary-strip"><div><span class="summary-mark summary-purple">${icon("users", 17)}</span><span><strong>${leads.length + 120}</strong><small>Tổng lead</small></span></div><div><span class="summary-mark summary-green">${icon("spark", 17)}</span><span><strong>${leads.filter((lead) => lead.score >= 80).length + 26}</strong><small>Ưu tiên AI</small></span></div><div><span class="summary-mark summary-orange">${icon("dots", 17)}</span><span><strong>${leads.filter((lead) => lead.verified === "Cần kiểm tra").length + 8}</strong><small>Cần xác minh</small></span></div><div class="summary-tip">${icon("spark", 16)} <span>Đồng bộ lần cuối <strong>vừa xong</strong></span></div></div>
    <section class="panel leads-panel"><div class="lead-tabs">${filters.map((filter) => `<button class="lead-tab ${ui.leadFilter === filter ? "selected" : ""}" data-lead-filter="${filter}">${filter}${filter === "Tất cả" ? `<span>${leads.length}</span>` : ""}</button>`).join("")}<div class="tab-spacer"></div><button class="table-control" data-action="table-filter">${icon("filter", 16)} Lọc</button><button class="table-control" data-action="export-leads">${icon("download", 16)} Xuất</button></div><div class="lead-tools"><label class="table-search">${icon("search", 16)}<input type="search" data-lead-search placeholder="Tìm theo tên, công ty, email..." value="${escapeHtml(ui.search)}"></label><span class="result-count">Hiển thị <strong>${filtered.length}</strong> trên ${leads.length} leads</span></div>${leadTable(filtered)}</section>`;
}

function activityGlyph(type) { return ({ call: "phone", email: "mail", meeting: "calendar", file: "file", note: "message" })[type] || "message"; }
function renderDetail() {
  const lead = store.getState().leads.find((item) => item.id === ui.selectedLeadId);
  if (!lead) { ui.page = "leads"; return renderLeads(); }
  const activity = lead.activity || [];
  return `<button class="back-link" data-nav="leads">${icon("chevron", 14)} Quay lại danh sách</button>
    <div class="detail-heading"><div class="detail-identity">${avatar(lead.company, ownerTone(lead.ownerInitials), "detail-avatar")}<div><div class="detail-kicker">${escapeHtml(lead.industry)} <span>·</span> Tạo ${formatDate(lead.created)}</div><h1>${escapeHtml(lead.name)}</h1><p>${escapeHtml(lead.role)} <span>tại</span> <strong>${escapeHtml(lead.company)}</strong></p><div class="detail-chips">${stageBadge(lead.stage)}<span class="ai-score ${lead.score >= 80 ? "high" : "medium"}">${icon("spark", 12)} ${lead.score} điểm AI</span></div></div></div><div class="detail-actions"><button class="button secondary" data-action="log-activity">${icon("plus", 15)} Ghi nhận hoạt động</button><button class="button primary" data-action="edit-lead">${icon("file", 15)} Chỉnh sửa</button></div></div>
    <div class="detail-grid"><div class="detail-main"><section class="panel detail-info"><div class="section-heading"><div><h2>Thông tin liên hệ</h2><p>Hồ sơ và chất lượng dữ liệu</p></div>${verifyBadge(lead.verified)}</div><div class="contact-grid"><div class="contact-field"><span>Email</span><a href="mailto:${escapeHtml(lead.email)}">${icon("mail", 14)} ${escapeHtml(lead.email)}</a></div><div class="contact-field"><span>Điện thoại</span><a href="tel:${escapeHtml(lead.phone)}">${icon("phone", 14)} ${escapeHtml(lead.phone)}</a></div><div class="contact-field"><span>Chức vụ</span><strong>${escapeHtml(lead.role)}</strong></div><div class="contact-field"><span>Ngành</span><strong>${escapeHtml(lead.industry)}</strong></div><div class="contact-field"><span>Nguồn lead</span><strong>${escapeHtml(lead.source)} <small class="field-muted">· ${escapeHtml(lead.sourceDetail)}</small></strong></div><div class="contact-field"><span>Ngày xác minh</span><strong>${lead.verified === "Đã xác minh" ? "12/12/2026" : "Chưa xác minh"}</strong></div></div></section>
    <section class="panel opportunity-card"><div class="section-heading"><div><h2>Nhu cầu & cơ hội</h2><p>Ghi lại điều khách hàng đang tìm kiếm</p></div><span class="opportunity-status">${icon("spark", 13)} Đang mở</span></div><div class="need-box"><span>Nhu cầu chính</span><p>${escapeHtml(lead.need)}</p></div><div class="opportunity-meta"><div><span>Ngân sách dự kiến</span><strong>${escapeHtml(lead.budget)}</strong></div><div><span>Thời gian dự kiến</span><strong>${escapeHtml(lead.timeline)}</strong></div><div><span>Mức độ chắc chắn</span><strong class="confidence confidence-${stageClass(lead.confidence)}"><i></i>${escapeHtml(lead.confidence)}</strong></div></div></section>
    <section class="panel activity-panel"><div class="section-heading"><div><h2>Lịch sử hoạt động</h2><p>Mọi tương tác với lead được lưu tại đây</p></div><button class="text-action" data-action="log-activity">${icon("plus", 14)} Ghi nhận</button></div>${activity.length ? `<div class="activity-timeline">${activity.map((item) => `<div class="timeline-item"><span class="timeline-icon">${icon(activityGlyph(item.type), 15)}</span><span class="timeline-line"></span><div><div class="timeline-title">${escapeHtml(item.title)}<time>${escapeHtml(item.time)}</time></div><p>${escapeHtml(item.note)}</p></div></div>`).join("")}</div>` : `<div class="empty-activity">${icon("calendar", 18)}<span>Chưa có hoạt động nào được ghi lại.</span><button class="text-action" data-action="log-activity">Thêm hoạt động đầu tiên</button></div>`}</section></div>
    <aside class="detail-aside"><section class="ai-coach-card"><div class="ai-card-label">${icon("spark", 14)} ASTRIQA AI COACH</div><h2>Gợi ý xác minh nhu cầu</h2><p>${escapeHtml(lead.name.split(" ").slice(-2).join(" "))} có khả năng cao đang đánh giá giải pháp trong thời gian ngắn. Còn thiếu một vài thông tin để tư vấn chính xác.</p><div class="ai-reason"><span>${icon("check", 13)}</span><span>Lead mới từ ${escapeHtml(lead.source.toLowerCase())} ${lead.created && isToday(lead.created) ? "hôm nay" : "trong 24 giờ"}</span></div><div class="ai-reason"><span>${icon("check", 13)}</span><span>Thời gian dự kiến: ${escapeHtml(lead.timeline)}</span></div><button class="ai-card-button" data-action="ai-questions">Xem câu hỏi gợi ý ${icon("arrow", 14)}</button></section>
    <section class="panel next-step-card"><div class="section-heading"><div><h2>Bước tiếp theo</h2><p>Đã lên lịch cho lead này</p></div><span class="next-step-dot"></span></div><div class="next-step-main"><span class="next-step-icon">${icon(lead.nextAction.toLowerCase().includes("gọi") ? "phone" : "mail", 17)}</span><div><strong>${escapeHtml(lead.nextAction)}</strong><small>${isToday(lead.nextAt) ? `Hôm nay, ${formatTime(lead.nextAt)}` : formatDate(lead.nextAt, { weekday: "long", day: "numeric", month: "long" })}</small></div></div><button class="button full-width secondary" data-action="add-task">${icon("plus", 15)} Tạo nhắc việc mới</button></section>
    <section class="panel data-quality-card"><div class="section-heading"><div><h2>Nguồn & chất lượng dữ liệu</h2><p>Minh bạch về độ tin cậy</p></div>${icon("dots", 17)}</div><div class="quality-row"><span>Nguồn tham khảo</span><strong>${escapeHtml(lead.source)}</strong></div><div class="quality-row"><span>Thời điểm thu thập</span><strong>${formatDate(lead.created, { day: "2-digit", month: "2-digit", year: "numeric" })}</strong></div><div class="quality-row"><span>Trạng thái xác minh</span>${verifyBadge(lead.verified)}</div><div class="quality-note">${icon("dots", 13)} AI chỉ dùng dữ kiện đã ghi nhận, không tự suy đoán thông tin khách hàng.</div></section></aside></div>`;
}

function renderPipeline() {
  const { leads } = store.getState();
  const activeStages = pipelineStages.slice(0, 5);
  return `${pageHeader("SALES WORKSPACE", "Pipeline bán hàng", "Theo dõi hành trình của mỗi cơ hội, từ lần chạm đầu tiên đến khi chốt deal.", `${button("Thêm lead", "add-lead", "primary", "plus")}`)}<div class="pipeline-toolbar"><div class="pipeline-filter">${avatar("An Nguyễn", "lavender", "tiny-avatar")} <span>Tất cả nhân viên</span>${icon("down", 14)}</div><div class="pipeline-period">${icon("calendar", 15)} 30 ngày gần nhất ${icon("down", 13)}</div><div class="pipeline-total"><span>Giá trị pipeline</span><strong>4,86 tỷ <i>${icon("arrow", 12)} 12%</i></strong></div></div><div class="kanban-board">${activeStages.map((stage, index) => { const cards = leads.filter((lead) => lead.stage === stage); const colors = ["#7e77f8", "#5598f2", "#34b89a", "#f3aa58", "#ec8d79"]; return `<section class="kanban-column"><div class="kanban-column-head"><span class="kanban-dot" style="--kanban:${colors[index]}"></span><strong>${stage}</strong><span class="kanban-count">${cards.length}</span><button class="more-button" data-action="column-menu">${icon("more", 17)}</button></div><div class="kanban-value">${index < 3 ? `${(cards.length * 180 + [960, 680, 510, 0, 0][index]).toLocaleString("vi-VN")} tr` : "—"}</div><div class="kanban-cards">${cards.map((lead) => `<article class="deal-card" data-lead="${lead.id}" tabindex="0" role="button"><div class="deal-card-top"><span class="deal-source">${icon(lead.industry === "Sự kiện" ? "calendar" : "building", 14)} ${escapeHtml(lead.industry)}</span><button class="row-more" data-action="lead-menu" data-id="${lead.id}">${icon("more", 16)}</button></div><h3>${escapeHtml(lead.company)}</h3><p>${escapeHtml(lead.need)}</p><div class="deal-card-foot"><span class="deal-value">${escapeHtml(lead.budget)}</span>${avatar(lead.owner, ownerTone(lead.ownerInitials), "tiny-avatar")}</div><div class="deal-card-meta"><span>${icon("clock", 12)} ${lead.nextAt ? (isPast(lead.nextAt) ? "Quá hạn" : isToday(lead.nextAt) ? "Hôm nay" : formatDate(lead.nextAt)) : "Chưa lên lịch"}</span><span class="ai-score ${lead.score >= 80 ? "high" : "medium"}">${icon("spark", 11)} ${lead.score}</span></div></article>`).join("")}${cards.length < 2 ? `<button class="kanban-add" data-action="add-lead">${icon("plus", 14)} Thêm lead</button>` : ""}</div></section>`; }).join("")}</div>`;
}

function taskRow(task, leads) {
  const lead = leads.find((item) => item.id === task.leadId);
  const overdue = !task.done && isPast(task.due);
  return `<div class="task-row ${task.done ? "task-done" : ""}"><button class="task-check ${task.done ? "checked" : ""}" data-task-toggle="${task.id}" aria-label="${task.done ? "Đánh dấu chưa hoàn thành" : "Hoàn thành tác vụ"}">${task.done ? icon("check", 14) : ""}</button><div class="task-row-main"><strong>${escapeHtml(task.title)}</strong><small>${escapeHtml(task.subtitle)}</small></div><span class="task-type">${icon(task.type === "Gọi điện" ? "phone" : task.type === "Email" ? "mail" : task.type === "Cuộc họp" ? "calendar" : "clock", 13)}${escapeHtml(task.type)}</span><span class="task-deadline ${overdue ? "overdue" : ""}">${isToday(task.due) ? formatTime(task.due) : formatDate(task.due)}${isToday(task.due) ? " hôm nay" : ""}${overdue ? " · Quá hạn" : ""}</span><button class="row-more" data-action="task-menu" data-id="${task.id}">${icon("more", 16)}</button>${lead ? `<button class="task-lead-link" data-lead="${lead.id}">${escapeHtml(lead.company)}</button>` : ""}</div>`;
}

function renderTasks() {
  const { tasks, leads } = store.getState();
  const filters = ["Tất cả", "Hôm nay", "Quá hạn", "Đã hoàn thành"];
  let tasksShown = tasks;
  if (ui.taskFilter === "Hôm nay") tasksShown = tasks.filter((task) => !task.done && isToday(task.due));
  if (ui.taskFilter === "Quá hạn") tasksShown = tasks.filter((task) => !task.done && isPast(task.due));
  if (ui.taskFilter === "Đã hoàn thành") tasksShown = tasks.filter((task) => task.done);
  const incomplete = tasks.filter((task) => !task.done);
  return `${pageHeader("MY WORKSPACE", "Công việc", "Nhịp làm việc hôm nay. Mỗi việc nhỏ giúp một cơ hội tiến thêm một bước.", `${button("Tạo tác vụ", "add-task", "primary", "plus")}`)}<div class="task-overview-grid"><article class="task-overview-card"><span class="task-overview-icon lavender">${icon("check", 17)}</span><div><strong>${incomplete.filter((task) => isToday(task.due)).length}</strong><span>Việc hôm nay</span></div><small>cần hoàn thành</small></article><article class="task-overview-card"><span class="task-overview-icon peach">${icon("clock", 17)}</span><div><strong>${incomplete.filter((task) => isPast(task.due)).length}</strong><span>Việc quá hạn</span></div><small>cần ưu tiên</small></article><article class="task-overview-card"><span class="task-overview-icon mint">${icon("calendar", 17)}</span><div><strong>${incomplete.filter((task) => new Date(task.due).getDate() === new Date().getDate() + 1).length}</strong><span>Sắp tới</span></div><small>trong 24 giờ</small></article></div><section class="panel task-manager"><div class="task-manager-tabs">${filters.map((filter) => `<button class="lead-tab ${ui.taskFilter === filter ? "selected" : ""}" data-task-filter="${filter}">${filter}${filter === "Tất cả" ? `<span>${tasks.length}</span>` : ""}</button>`).join("")}<div class="tab-spacer"></div><button class="table-control" data-action="task-sort">${icon("filter", 15)} Sắp xếp</button></div><div class="task-list large-task-list">${tasksShown.length ? [...tasksShown].sort((a, b) => Number(a.done) - Number(b.done) || new Date(a.due) - new Date(b.due)).map((task) => taskRow(task, leads)).join("") : `<div class="empty-state"><span class="empty-icon">${icon("check", 20)}</span><strong>Không có công việc trong mục này</strong><p>Mọi thứ đang được theo dõi rõ ràng.</p></div>`}</div></section>`;
}

function renderReports() {
  const { leads } = store.getState();
  const stages = pipelineStages.slice(0, 5);
  const sourceCounts = sourceBreakdown.map((source) => ({ ...source, real: leads.filter((lead) => lead.source === source.name).length }));
  return `${pageHeader("GROWTH OVERVIEW", "Báo cáo hiệu quả", "Đo tốc độ phản hồi, nguồn lead và tiến triển của pipeline.", `<button class="button secondary" data-action="export-report">${icon("download", 15)} Xuất báo cáo</button>`)}<div class="report-kpis"><article class="report-kpi"><span>Tốc độ phản hồi</span><strong>18 <small>phút</small></strong><div><i></i> nhanh hơn 12% tháng trước</div></article><article class="report-kpi"><span>Lead có hành động tiếp theo</span><strong>86<small>%</small></strong><div><i></i> +6,4% tháng trước</div></article><article class="report-kpi"><span>Hoàn thành tác vụ đúng hạn</span><strong>92<small>%</small></strong><div><i></i> mục tiêu: 90%</div></article><article class="report-kpi"><span>Tỷ lệ chuyển đổi</span><strong>24,8<small>%</small></strong><div><i></i> +3,2% tháng trước</div></article></div><div class="report-grid"><section class="panel chart-panel"><div class="panel-heading"><div><h2>Lead mới & chuyển đổi</h2><p>Thống kê 6 tháng gần nhất</p></div><button class="period-select" data-action="period">6 tháng ${icon("down", 13)}</button></div><div class="chart-legend"><span><i></i>Lead mới</span><span><i></i>Chuyển đổi</span></div><div class="line-chart"><div class="chart-y-labels"><span>40</span><span>30</span><span>20</span><span>10</span><span>0</span></div><div class="chart-body"><div class="chart-gridlines"><i></i><i></i><i></i><i></i><i></i></div><svg viewBox="0 0 600 230" preserveAspectRatio="none"><defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6d6bf4" stop-opacity=".2"/><stop offset="1" stop-color="#6d6bf4" stop-opacity="0"/></linearGradient></defs><path class="chart-area" d="M0 174 C30 160 49 178 77 151 S124 142 154 158 S201 126 231 119 S277 132 308 100 S354 123 385 92 S430 103 462 72 S507 89 539 55 S573 71 600 36 V230 H0Z"/><path class="chart-line primary-line" d="M0 174 C30 160 49 178 77 151 S124 142 154 158 S201 126 231 119 S277 132 308 100 S354 123 385 92 S430 103 462 72 S507 89 539 55 S573 71 600 36"/><path class="chart-line secondary-line" d="M0 204 C30 195 50 203 77 185 S125 187 154 191 S201 176 231 172 S278 185 308 157 S355 170 385 152 S430 158 462 142 S508 149 539 126 S574 136 600 118"/></svg><div class="chart-x-labels"><span>Jul</span><span>Agu</span><span>Sep</span><span>Oct</span><span>Nov</span><span>Thg 12</span></div></div></div></section><section class="panel report-source-panel"><div class="panel-heading"><div><h2>Hiệu quả theo nguồn</h2><p>Lead thu được theo kênh</p></div>${icon("more", 17)}</div><div class="report-sources">${sourceCounts.map((source) => `<div class="report-source-row"><span class="source-color" style="--legend:${source.color}"></span><span>${source.name}</span><strong>${source.real + source.count}</strong><div class="source-progress"><i style="width:${source.percent}%;--legend:${source.color}"></i></div><small>${source.percent}%</small></div>`).join("")}</div><div class="report-insight">${icon("spark", 16)}<p><strong>Website đang mang lại nhiều lead nhất.</strong><br>Lead từ giới thiệu có tỷ lệ tiến tới báo giá cao hơn 1,6×.</p></div></section></div><section class="panel stage-report"><div class="panel-heading"><div><h2>Tiến độ theo pipeline</h2><p>Số lead và giá trị cơ hội theo giai đoạn</p></div><button class="text-action" data-nav="pipeline">Xem pipeline ${icon("chevron", 14)}</button></div><div class="stage-report-bars">${stages.map((stage, i) => `<div class="stage-report-row"><span>${stage}</span><div><i style="width:${[88, 72, 60, 39, 22][i]}%"></i></div><strong>${leads.filter((lead) => lead.stage === stage).length + [32, 28, 19, 14, 8][i]}</strong><small>${["1,42 tỷ", "1,08 tỷ", "940 tr", "680 tr", "520 tr"][i]}</small></div>`).join("")}</div></section>`;
}

function selectOptions(values, current) {
  return values.map((value) => `<option ${value === current ? "selected" : ""}>${escapeHtml(value)}</option>`).join("");
}

function renderModal() {
  if (!ui.modal) return "";
  if (ui.modal.type === "lead") return `<div class="modal-backdrop" data-modal-dismiss><section class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-heading"><div><span class="modal-kicker">CRM WORKSPACE</span><h2 id="modal-title">${ui.modal.edit ? "Chỉnh sửa lead" : "Thêm lead mới"}</h2><p>Ghi nhận thông tin để đội ngũ không bỏ lỡ cơ hội.</p></div><button class="icon-button" data-action="close-modal">${icon("close", 18)}</button></div><form id="lead-form"><div class="form-grid"><label class="form-field"><span>Tên liên hệ <i>*</i></span><input name="name" required placeholder="Ví dụ: Nguyễn Minh Anh" value="${escapeHtml(ui.modal.lead?.name || "")}"></label><label class="form-field"><span>Doanh nghiệp <i>*</i></span><input name="company" required placeholder="Tên doanh nghiệp" value="${escapeHtml(ui.modal.lead?.company || "")}"></label><label class="form-field"><span>Email</span><input name="email" type="email" placeholder="ten@congty.vn" value="${escapeHtml(ui.modal.lead?.email || "")}"></label><label class="form-field"><span>Số điện thoại</span><input name="phone" placeholder="+84" value="${escapeHtml(ui.modal.lead?.phone || "")}"></label><label class="form-field"><span>Nguồn lead</span><select name="source">${selectOptions(["Website", "Giới thiệu", "Facebook", "LinkedIn", "Sự kiện", "Instagram", "Khác"], ui.modal.lead?.source || "Website")}</select></label><label class="form-field"><span>Người phụ trách</span><select name="owner">${selectOptions(["An Nguyễn", "Huy Trần", "Linh Lê", "Minh Lê"], ui.modal.lead?.owner || "An Nguyễn")}</select></label><label class="form-field"><span>Ngành</span><select name="industry">${selectOptions(["Tự động hóa", "Xây dựng", "Sự kiện", "Thiết bị", "Khác"], ui.modal.lead?.industry || "Tự động hóa")}</select></label><label class="form-field"><span>Giai đoạn</span><select name="stage">${selectOptions(["Lead mới", "Đã liên hệ", "Đang tư vấn", "Báo giá", "Đàm phán"], ui.modal.lead?.stage || "Lead mới")}</select></label><label class="form-field full-field"><span>Nhu cầu / ghi chú</span><textarea name="need" rows="3" placeholder="Khách hàng đang cần giải pháp gì?">${escapeHtml(ui.modal.lead?.need || "")}</textarea></label></div><div class="form-note">${icon("dots", 14)} Trường chưa xác minh sẽ được đánh dấu để đội ngũ kiểm tra.</div><div class="modal-footer"><button type="button" class="button secondary" data-action="close-modal">Huỷ</button><button type="submit" class="button primary">${ui.modal.edit ? "Lưu thay đổi" : "Tạo lead"} ${icon("chevron", 14)}</button></div></form></section></div>`;
  if (ui.modal.type === "filters") return `<div class="modal-backdrop" data-modal-dismiss><section class="modal-card compact-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-heading"><div><span class="modal-kicker">LEAD FILTERS</span><h2 id="modal-title">Lọc danh sách leads</h2><p>Kết hợp nguồn lead và người phụ trách để thu hẹp kết quả.</p></div><button class="icon-button" data-action="close-modal">${icon("close", 18)}</button></div><form id="filter-form"><label class="form-field"><span>Nguồn lead</span><select name="source">${selectOptions(["Tất cả nguồn", ...new Set(store.getState().leads.map((lead) => lead.source))], ui.sourceFilter)}</select></label><label class="form-field"><span>Người phụ trách</span><select name="owner">${selectOptions(["Tất cả nhân viên", ...new Set(store.getState().leads.map((lead) => lead.owner))], ui.ownerFilter)}</select></label><div class="modal-footer"><button type="button" class="button secondary" data-action="clear-filters">Xoá bộ lọc</button><button type="submit" class="button primary">Áp dụng bộ lọc ${icon("chevron", 14)}</button></div></form></section></div>`;
  if (ui.modal.type === "task") return `<div class="modal-backdrop" data-modal-dismiss><section class="modal-card compact-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-heading"><div><span class="modal-kicker">FOLLOW UP</span><h2 id="modal-title">Tạo tác vụ mới</h2><p>Lên lịch bước tiếp theo để cơ hội luôn tiến triển.</p></div><button class="icon-button" data-action="close-modal">${icon("close", 18)}</button></div><form id="task-form"><label class="form-field"><span>Tên công việc <i>*</i></span><input name="title" required placeholder="Ví dụ: Gọi lại xác minh nhu cầu"></label><div class="form-grid compact-form-grid"><label class="form-field"><span>Loại</span><select name="type"><option>Gọi điện</option><option>Email</option><option>Cuộc họp</option><option>Nhắc việc</option></select></label><label class="form-field"><span>Ngày giờ</span><input name="due" type="datetime-local" required></label></div><label class="form-field"><span>Liên kết lead</span><select name="leadId"><option value="">Chọn lead</option>${store.getState().leads.map((lead) => `<option value="${lead.id}">${escapeHtml(lead.company)}</option>`).join("")}</select></label><div class="modal-footer"><button type="button" class="button secondary" data-action="close-modal">Huỷ</button><button type="submit" class="button primary">Tạo tác vụ ${icon("chevron", 14)}</button></div></form></section></div>`;
  if (ui.modal.type === "ai") return `<div class="modal-backdrop" data-modal-dismiss><section class="modal-card ai-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-heading"><div><span class="modal-kicker">${icon("spark", 13)} ASTRIQA AI · GỢI Ý CÓ CĂN CỨ</span><h2 id="modal-title">Câu hỏi nên xác minh</h2><p>Dùng các câu hỏi này để kiểm tra nhu cầu. AI không thay bạn quyết định.</p></div><button class="icon-button" data-action="close-modal">${icon("close", 18)}</button></div><div class="ai-question-list"><div><span>01</span><p>“Quy mô dự án và số lượng dây chuyền cần triển khai hiện tại là bao nhiêu?”</p>${icon("check", 16)}</div><div><span>02</span><p>“Anh/chị mong muốn hoàn thành lắp đặt vào thời điểm nào?”</p>${icon("check", 16)}</div><div><span>03</span><p>“Ngoài tiêu chí kỹ thuật, yếu tố nào quan trọng nhất khi chọn đối tác?”</p>${icon("check", 16)}</div></div><div class="ai-citation">${icon("dots", 14)} Gợi ý dựa trên nhu cầu: “${escapeHtml(store.getState().leads.find((lead) => lead.id === ui.selectedLeadId)?.need || "Thông tin lead mới") }”</div><div class="modal-footer"><button class="button secondary" data-action="close-modal">Đóng</button><button class="button primary" data-action="create-ai-task">Tạo nhắc việc hỏi khách ${icon("chevron", 14)}</button></div></section></div>`;
  if (ui.modal.type === "activity") return `<div class="modal-backdrop" data-modal-dismiss><section class="modal-card compact-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-heading"><div><span class="modal-kicker">CRM ACTIVITY</span><h2 id="modal-title">Ghi nhận hoạt động</h2><p>Lưu lịch sử trao đổi để cả đội cùng nắm được.</p></div><button class="icon-button" data-action="close-modal">${icon("close", 18)}</button></div><form id="activity-form"><label class="form-field"><span>Loại hoạt động</span><select name="type"><option value="call">Cuộc gọi</option><option value="email">Email</option><option value="meeting">Cuộc họp</option><option value="note">Ghi chú</option></select></label><label class="form-field"><span>Tiêu đề <i>*</i></span><input name="title" required placeholder="Ví dụ: Đã trao đổi với khách hàng"></label><label class="form-field"><span>Ghi chú</span><textarea name="note" rows="3" placeholder="Nội dung chính, nhu cầu hoặc việc tiếp theo..."></textarea></label><div class="modal-footer"><button type="button" class="button secondary" data-action="close-modal">Huỷ</button><button type="submit" class="button primary">Lưu hoạt động ${icon("chevron", 14)}</button></div></form></section></div>`;
  return "";
}

function pageContent() {
  if (ui.page === "overview") return renderOverview();
  if (ui.page === "leads") return renderLeads();
  if (ui.page === "detail") return renderDetail();
  if (ui.page === "pipeline") return renderPipeline();
  if (ui.page === "tasks") return renderTasks();
  if (ui.page === "reports") return renderReports();
  return renderOverview();
}

let root;
let toastTimer;
function render() {
  const focused = document.activeElement?.getAttribute("data-global-search") !== null ? "global" : document.activeElement?.getAttribute("data-lead-search") !== null ? "lead" : null;
  const selection = document.activeElement?.selectionStart;
  root.innerHTML = shell(pageContent());
  if (focused) {
    const input = root.querySelector(focused === "global" ? "[data-global-search]" : "[data-lead-search]");
    input?.focus(); input?.setSelectionRange(selection, selection);
  }
  if (ui.toast) showToast(ui.toast);
}

function showToast(message) {
  ui.toast = message;
  const toastRoot = document.querySelector("#toast-root");
  if (!toastRoot) return;
  toastRoot.innerHTML = `<div class="toast">${icon("check", 15)}<span>${escapeHtml(message)}</span><button data-action="dismiss-toast">${icon("close", 14)}</button></div>`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { ui.toast = ""; const node = document.querySelector("#toast-root .toast"); node?.classList.add("toast-exit"); setTimeout(() => { const current = document.querySelector("#toast-root"); if (current) current.innerHTML = ""; }, 180); }, 3000);
}

function openModal(type, data = {}) { ui.modal = { type, ...data }; render(); }
function closeModal() { ui.modal = null; render(); }
function goTo(page) { ui.page = page; ui.selectedLeadId = null; ui.search = ""; render(); document.querySelector("#sidebar")?.classList.remove("sidebar-open"); }
function openLead(id) { ui.selectedLeadId = id; ui.page = "detail"; render(); }

function exportLeads() {
  const leads = store.getState().leads;
  const columns = ["name", "company", "role", "email", "phone", "source", "stage", "score", "owner", "industry", "need", "verified"];
  const csv = [columns.join(","), ...leads.map((lead) => columns.map((column) => `"${String(lead[column] ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = "astriqa-leads.csv"; a.click(); URL.revokeObjectURL(url);
  showToast("Đã xuất danh sách lead thành CSV.");
}

function exportReport() {
  const { leads, tasks } = store.getState();
  const rows = [["Chỉ số", "Giá trị"], ["Tổng lead", leads.length], ["Tác vụ chưa hoàn thành", tasks.filter((task) => !task.done).length], ["Tác vụ quá hạn", tasks.filter((task) => !task.done && isPast(task.due)).length], ...pipelineStages.map((stage) => [`Lead · ${stage}`, leads.filter((lead) => lead.stage === stage).length]), ...sourceBreakdown.map((source) => [`Nguồn · ${source.name}`, leads.filter((lead) => lead.source === source.name).length])];
  const csv = rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = "astriqa-report.csv"; a.click(); URL.revokeObjectURL(url);
  showToast("Đã xuất số liệu pipeline và nguồn lead.");
}

function parseCsv(text) {
  const rows = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean).map((line) => line.match(/("(?:[^"]|"")*"|[^,]*)(,|$)/g)?.map((cell) => cell.replace(/,$/, "").replace(/^"|"$/g, "").replaceAll('""', '"')) || []);
  if (rows.length < 2) return [];
  const header = rows[0].map((value) => value.trim().toLowerCase());
  const pick = (row, keys) => { const index = header.findIndex((name) => keys.some((key) => name.includes(key))); return index >= 0 ? row[index]?.trim() || "" : ""; };
  return rows.slice(1).filter((row) => row.some(Boolean)).map((row) => ({ id: `l-${crypto.randomUUID()}`, name: pick(row, ["name", "tên"]), company: pick(row, ["company", "công ty", "doanh nghiệp"]), role: pick(row, ["role", "chức vụ"]), email: pick(row, ["email", "mail"]), phone: pick(row, ["phone", "điện thoại", "số điện thoại"]), source: pick(row, ["source", "nguồn"]) || "Nhập từ CSV", sourceDetail: "Tệp nhập CSV", stage: "Lead mới", score: 50, owner: "An Nguyễn", ownerInitials: "AN", industry: "Chưa phân loại", need: "", budget: "Chưa xác nhận", timeline: "Chưa xác nhận", confidence: "Thấp", verified: "Cần kiểm tra", created: new Date().toISOString(), lastActivity: "Chưa có hoạt động", nextAction: "Xác minh thông tin", nextAt: new Date(Date.now() + 86400000).toISOString(), activity: [] })).filter((lead) => lead.name || lead.company);
}

function handleAction(action, target) {
  if (action === "add-lead") openModal("lead");
  else if (action === "edit-lead") { const lead = store.getState().leads.find((item) => item.id === ui.selectedLeadId); openModal("lead", { lead, edit: true }); }
  else if (action === "add-task") openModal("task");
  else if (action === "close-modal") closeModal();
  else if (action === "log-activity") openModal("activity");
  else if (action === "ai-questions") openModal("ai");
  else if (action === "view-priorities") { ui.page = "leads"; ui.leadFilter = "Ưu tiên AI"; ui.search = ""; render(); }
  else if (action === "export-leads") exportLeads();
  else if (action === "import-leads") document.querySelector("#csv-input")?.click();
  else if (action === "export-report") exportReport();
  else if (action === "create-ai-task") { const lead = store.getState().leads.find((item) => item.id === ui.selectedLeadId); store.addTask({ title: `Xác minh nhu cầu với ${lead?.company || "lead mới"}`, subtitle: "Dùng câu hỏi gợi ý từ Astriqa AI", due: new Date(Date.now() + 86400000).toISOString(), type: "Gọi điện", leadId: lead?.id || null, priority: "Vừa" }); ui.modal = null; render(); showToast("Đã tạo nhắc việc xác minh nhu cầu."); }
  else if (action === "toggle-sidebar") document.querySelector("#sidebar")?.classList.toggle("sidebar-open");
  else if (action === "notifications") showToast("Bạn đã xem hết thông báo mới.");
  else if (action === "profile") showToast("Tài khoản An Nguyễn · Quản trị viên");
  else if (action === "lead-menu") openLead(target.dataset.id);
  else if (action === "task-menu") { store.toggleTask(target.dataset.id); showToast("Đã cập nhật trạng thái công việc."); }
  else if (action === "new-segment" || action === "filter-industry") showToast("Bộ lọc ngành đã sẵn sàng tuỳ chỉnh.");
  else if (action === "table-filter") openModal("filters");
  else if (action === "clear-filters") { ui.sourceFilter = "Tất cả nguồn"; ui.ownerFilter = "Tất cả nhân viên"; ui.modal = null; render(); }
  else if (action === "period" || action === "task-sort" || action === "pipeline-menu" || action === "column-menu" || action === "lead-menu" || action === "task-menu") showToast("Tuỳ chọn đã sẵn sàng cho cấu hình tiếp theo.");
  else if (action === "dismiss-toast") { ui.toast = ""; document.querySelector("#toast-root").innerHTML = ""; }
}

function bindEvents() {
  const onClick = (event) => {
    const nav = event.target.closest("[data-nav]");
    if (nav) { event.preventDefault(); goTo(nav.dataset.nav); return; }
    const lead = event.target.closest("[data-lead]");
    if (lead && !event.target.closest("[data-action]")) { openLead(lead.dataset.lead); return; }
    const filter = event.target.closest("[data-lead-filter]");
    if (filter) { ui.leadFilter = filter.dataset.leadFilter; render(); return; }
    const taskFilter = event.target.closest("[data-task-filter]");
    if (taskFilter) { ui.taskFilter = taskFilter.dataset.taskFilter; render(); return; }
    const taskToggle = event.target.closest("[data-task-toggle]");
    if (taskToggle) { store.toggleTask(taskToggle.dataset.taskToggle); showToast("Đã cập nhật trạng thái công việc."); return; }
    const actionTarget = event.target.closest("[data-action]");
    if (actionTarget) { handleAction(actionTarget.dataset.action, actionTarget); return; }
    if (event.target.matches("[data-modal-dismiss]")) closeModal();
  };
  const onInput = (event) => {
    if (event.target.matches("[data-global-search], [data-lead-search]")) { ui.search = event.target.value; render(); }
  };
  const onKeydown = (event) => {
    if (event.target.matches("[data-lead]" ) && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); openLead(event.target.dataset.lead); }
    if (event.key === "Escape" && ui.modal) closeModal();
  };
  const onSubmit = (event) => {
    event.preventDefault(); const form = event.target; const data = new FormData(form);
    if (form.id === "filter-form") {
      ui.sourceFilter = String(data.get("source")); ui.ownerFilter = String(data.get("owner")); ui.modal = null; render();
    } else if (form.id === "lead-form") {
      const name = String(data.get("name")).trim(); const company = String(data.get("company")).trim();
      const existing = ui.modal.lead;
      const lead = { ...(existing || {}), name, company, role: existing?.role || "Chưa cập nhật", email: String(data.get("email")).trim(), phone: String(data.get("phone")).trim(), source: String(data.get("source")), sourceDetail: existing?.sourceDetail || "Nhập thủ công", stage: String(data.get("stage")), score: existing?.score ?? 50, owner: String(data.get("owner")), ownerInitials: initials(String(data.get("owner"))), industry: String(data.get("industry")), need: String(data.get("need")).trim() || "Chưa ghi nhận nhu cầu.", budget: existing?.budget || "Chưa xác nhận", timeline: existing?.timeline || "Chưa xác nhận", confidence: existing?.confidence || "Thấp", verified: existing?.verified || "Cần kiểm tra", created: existing?.created || new Date().toISOString(), lastActivity: existing?.lastActivity || "Vừa thêm", nextAction: existing?.nextAction || "Xác minh thông tin", nextAt: existing?.nextAt || new Date(Date.now() + 86400000).toISOString() };
      if (ui.modal.edit) { store.updateLead(ui.modal.lead.id, { ...ui.modal.lead, ...lead }); ui.modal = null; render(); showToast("Thông tin lead đã được cập nhật."); }
      else { store.addLead(lead); ui.modal = null; render(); showToast("Đã tạo lead mới trong danh sách."); }
    } else if (form.id === "task-form") {
      const dueInput = String(data.get("due"));
      store.addTask({ title: String(data.get("title")).trim(), subtitle: "Tác vụ mới", type: String(data.get("type")), due: dueInput ? new Date(dueInput).toISOString() : new Date(Date.now() + 86400000).toISOString(), leadId: String(data.get("leadId")) || null, priority: "Vừa" });
      ui.modal = null; render(); showToast("Đã tạo tác vụ mới.");
    } else if (form.id === "activity-form") {
      const lead = store.getState().leads.find((item) => item.id === ui.selectedLeadId);
      if (lead) store.updateLead(lead.id, { activity: [{ type: String(data.get("type")), title: String(data.get("title")).trim(), note: String(data.get("note")).trim() || "Chưa có ghi chú.", time: "Vừa xong" }, ...(lead.activity || [])] });
      ui.modal = null; render(); showToast("Hoạt động đã được lưu vào hồ sơ.");
    }
  };
  const onChange = (event) => {
    if (event.target.matches("#csv-input") && event.target.files[0]) {
      const file = event.target.files[0]; const reader = new FileReader();
      reader.onload = () => { const imported = parseCsv(String(reader.result)); if (imported.length) { store.importLeads(imported); ui.page = "leads"; ui.search = ""; render(); showToast(`Đã nhập ${imported.length} lead từ ${file.name}.`); } else showToast("Không tìm thấy dữ liệu hợp lệ trong tệp CSV."); event.target.value = ""; };
      reader.readAsText(file, "utf-8");
    }
  };
  const onWindowKeydown = (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); root.querySelector("[data-global-search]")?.focus(); }
  };
  root.addEventListener("click", onClick);
  root.addEventListener("input", onInput);
  root.addEventListener("keydown", onKeydown);
  root.addEventListener("submit", onSubmit);
  root.addEventListener("change", onChange);
  window.addEventListener("keydown", onWindowKeydown);
  return () => {
    root.removeEventListener("click", onClick);
    root.removeEventListener("input", onInput);
    root.removeEventListener("keydown", onKeydown);
    root.removeEventListener("submit", onSubmit);
    root.removeEventListener("change", onChange);
    window.removeEventListener("keydown", onWindowKeydown);
  };
}

export function startApp(element) {
  root = element;
  render();
  const unbindEvents = bindEvents();
  const unsubscribe = store.subscribe(render);
  return () => { unbindEvents(); unsubscribe(); };
}
