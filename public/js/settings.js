let isUserAdmin = false;

function getInitials(name) {

    if (!name) {
        return "";
    }

    const parts = name.trim().split(/\s+/);

    const first = parts[0][0] || "";
    const last = parts.length > 1 ? parts[parts.length - 1][0] : "";

    return (first + last).toUpperCase();
}


function renderHeader(me) {

    document.getElementById("userAvatar").textContent = getInitials(me.name);
    document.getElementById("userName").textContent = me.name;

    document.getElementById("userRole").textContent =
        me.role === "Administrator" ? "Administrator" : me.subsidiary;

    const display = me.role === "Administrator" ? "block" : "none";

    document.getElementById("adminNav").style.display = display;
    document.getElementById("allAlertsNav").style.display = display;
    if (me.role === "Administrator") loadDeliveryProblemCount();
}

function loadDeliveryProblemCount() {
    fetch("/api/admin/delivery-problems")
        .then(response => response.ok ? response.json() : [])
        .then(problems => {
            const count = document.getElementById("deliveryProblemsCount");
            count.textContent = problems.length;
            document.getElementById("deliveryProblemsNav").classList.toggle("has-delivery-problems", problems.length > 0);
        })
        .catch(error => console.error("Unable to load delivery problem count:", error));
}


async function init() {

    const meResponse = await fetch("/api/users/me");
    const me = await meResponse.json();

    renderHeader(me);

    isUserAdmin = me.role === "Administrator";

    if (!isUserAdmin) {
        document.getElementById("accessDenied").classList.remove("hidden");
        return;
    }

    document.getElementById("settingsContent").classList.remove("hidden");

    await loadEmailTemplates();
}


/* ============ EMAIL TEMPLATES ============ */

async function loadEmailTemplates() {

    const response = await fetch("/api/settings/email-templates");
    const templates = await response.json();

    document.getElementById("reminderSubject").value = templates.reminder.subject;
    document.getElementById("reminderBody").value = templates.reminder.body;
    document.getElementById("dueDateSubject").value = templates.dueDate ? templates.dueDate.subject : "";
    document.getElementById("dueDateBody").value = templates.dueDate ? templates.dueDate.body : "";
    document.getElementById("escalationSubject").value = templates.escalation.subject;
    document.getElementById("escalationBody").value = templates.escalation.body;
}


async function saveEmailTemplates() {

    const payload = {
        reminder: {
            subject: document.getElementById("reminderSubject").value,
            body: document.getElementById("reminderBody").value
        },
        escalation: {
            subject: document.getElementById("escalationSubject").value,
            body: document.getElementById("escalationBody").value
        },
        dueDate: {
            subject: document.getElementById("dueDateSubject").value,
            body: document.getElementById("dueDateBody").value
        }
    };

    const response = await fetch("/api/settings/email-templates", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        const data = await response.json();
        alert(data.message || "Unable to save email templates.");
        return;
    }

    const msg = document.getElementById("templatesSavedMsg");
    msg.classList.remove("hidden");
    setTimeout(() => msg.classList.add("hidden"), 2000);
}


init();
