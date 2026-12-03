function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function getInitials(name) {
    if (!name) return "";
    const parts = name.trim().split(/\s+/);
    return ((parts[0][0] || "") + (parts.length > 1 ? parts[parts.length - 1][0] || "" : "")).toUpperCase();
}

async function init() {
    const response = await fetch("/api/users/me");
    const me = await response.json();

    document.getElementById("userAvatar").textContent = getInitials(me.name);
    document.getElementById("userName").textContent = me.name;
    document.getElementById("userRole").textContent = me.role === "Administrator" ? "Administrator" : me.subsidiary;

    if (me.role !== "Administrator") {
        document.getElementById("accessDenied").classList.remove("hidden");
        return;
    }

    document.getElementById("adminNav").style.display = "block";
    document.getElementById("allAlertsNav").style.display = "block";
    document.getElementById("subsidiariesContent").classList.remove("hidden");
    loadDeliveryProblemCount();
    await loadDomains();
}

function loadDeliveryProblemCount() {
    fetch("/api/admin/delivery-problems")
        .then(response => response.ok ? response.json() : [])
        .then(problems => {
            document.getElementById("deliveryProblemsCount").textContent = problems.length;
            document.getElementById("deliveryProblemsNav").classList.toggle("has-delivery-problems", problems.length > 0);
        })
        .catch(error => console.error("Unable to load delivery problem count:", error));
}

async function loadDomains() {
    const response = await fetch("/api/settings/subsidiary-domains");
    const domainMap = await response.json();
    const container = document.getElementById("domainRows");
    container.innerHTML = "";
    Object.entries(domainMap).forEach(([domain, value]) => addDomainRow(domain, value));
}

function addDomainRow(domain = "", value = "") {
    const isAmbiguous = value && typeof value === "object";
    const row = document.createElement("div");
    row.className = "domain-row";
    row.innerHTML = `
        <div class="form-row">
            <div class="form-group">
                <label>Domain</label>
                <input class="domain-name" value="${escapeHtml(domain)}" placeholder="example.com">
            </div>
            <div class="form-group">
                <label>Type</label>
                <select class="domain-type" onchange="toggleDomainType(this)">
                    <option value="single" ${!isAmbiguous ? "selected" : ""}>Single subsidiary</option>
                    <option value="ambiguous" ${isAmbiguous ? "selected" : ""}>Multiple - ask which one</option>
                </select>
            </div>
        </div>
        <div class="single-fields" style="${isAmbiguous ? "display:none;" : ""}">
            <div class="form-group">
                <label>Subsidiary</label>
                <input class="domain-subsidiary" value="${!isAmbiguous ? escapeHtml(value) : ""}" placeholder="Norrenberger Pension">
            </div>
        </div>
        <div class="ambiguous-fields" style="${isAmbiguous ? "" : "display:none;"}">
            <div class="form-group">
                <label>Question to ask at signup</label>
                <input class="domain-question" value="${isAmbiguous ? escapeHtml(value.question) || "" : ""}" placeholder="Which subsidiary are you part of?">
            </div>
            <div class="form-group">
                <label>Options (comma separated)</label>
                <input class="domain-options" value="${isAmbiguous ? escapeHtml((value.options || []).join(", ")) : ""}" placeholder="Subsidiary A, Subsidiary B">
            </div>
        </div>
        <button type="button" class="secondary-button" onclick="this.closest('.domain-row').remove()">Remove</button>
    `;
    document.getElementById("domainRows").appendChild(row);
}

function toggleDomainType(select) {
    const row = select.closest(".domain-row");
    const isAmbiguous = select.value === "ambiguous";
    row.querySelector(".single-fields").style.display = isAmbiguous ? "none" : "";
    row.querySelector(".ambiguous-fields").style.display = isAmbiguous ? "" : "none";
}

function collectDomainMap() {
    const domainMap = {};
    document.querySelectorAll(".domain-row").forEach(row => {
        const domain = row.querySelector(".domain-name").value.trim().toLowerCase();
        if (!domain) return;

        if (row.querySelector(".domain-type").value === "single") {
            domainMap[domain] = row.querySelector(".domain-subsidiary").value.trim();
        } else {
            const options = row.querySelector(".domain-options").value
                .split(",")
                .map(option => option.trim())
                .filter(Boolean);
            domainMap[domain] = {
                ambiguous: true,
                question: row.querySelector(".domain-question").value.trim(),
                options
            };
        }
    });
    return domainMap;
}

async function saveDomains() {
    const response = await fetch("/api/settings/subsidiary-domains", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(collectDomainMap())
    });

    if (!response.ok) {
        const data = await response.json();
        alert(data.message || "Unable to save domain rules.");
        return;
    }

    const msg = document.getElementById("domainsSavedMsg");
    msg.classList.remove("hidden");
    setTimeout(() => msg.classList.add("hidden"), 2000);
}

init();
