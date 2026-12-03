const test = require("node:test");
const assert = require("node:assert/strict");
const ExcelJS = require("exceljs");

const { buildTemplateBuffer, buildRecipients, parseWorkbook } = require("../services/alertImportService");

test("batch import recipients are the creator and the collaborators, like the single-alert form", () => {
    assert.deepEqual(
        buildRecipients("me@example.com", ["ada@example.com", "bayo@example.com"]),
        ["me@example.com", "ada@example.com", "bayo@example.com"]
    );
});

test("batch import recipients ignore repeats in any letter case and blank creators", () => {
    assert.deepEqual(
        buildRecipients("Me@example.com", ["ME@example.com", "ada@example.com"], ["ADA@example.com", "extra@example.com"]),
        ["Me@example.com", "ada@example.com", "extra@example.com"]
    );
    assert.deepEqual(buildRecipients("", ["ada@example.com"]), ["ada@example.com"]);
    assert.deepEqual(buildRecipients(undefined, []), []);
});

test("the import template has no Recipient Emails column and its sample row still lines up", async () => {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await buildTemplateBuffer());

    const sheet = workbook.getWorksheet("Alerts");
    const header = sheet.getRow(1).values.slice(1);
    const sample = sheet.getRow(2).values.slice(1);

    assert.equal(header.includes("Recipient Emails"), false);
    assert.ok(header.includes("Collaborator Emails"));
    assert.ok(header.includes("Escalation Recipient Emails"));
    assert.ok(header.includes("Due Day"));
    assert.ok(header.includes("Due Month"));
    assert.ok(header.includes("Due Year"));
    assert.equal(sample[header.indexOf("Frequency Unit")], "month");
    assert.equal(sample[header.indexOf("Escalation Unit")], "hour");

    for (const column of ["Subsidiary", "Due Day", "Due Month", "Due Year", "Frequency Unit", "Reminder Unit", "Reminder Repeat Unit", "Escalation Enabled", "Escalation Unit"]) {
        const index = header.indexOf(column) + 1;
        assert.equal(sheet.getCell(3, index).dataValidation.type, "list", `${column} should have a dropdown`);
    }
    assert.equal(sheet.getCell(3, header.indexOf("Due Time") + 1).dataValidation.type, "time");
});

test("batch import combines the selected due day, month, and year", async () => {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await buildTemplateBuffer());

    const sheet = workbook.getWorksheet("Alerts");
    const header = sheet.getRow(1).values.slice(1);
    sheet.getCell(2, header.indexOf("Collaborator Emails") + 1).value = "";

    const parsed = await parseWorkbook(await workbook.xlsx.writeBuffer());
    assert.equal(parsed.results[0].ok, true, parsed.results[0].error);
    const day = String(sheet.getCell(2, header.indexOf("Due Day") + 1).value).padStart(2, "0");
    const month = String(sheet.getCell(2, header.indexOf("Due Month") + 1).value).padStart(2, "0");
    const year = sheet.getCell(2, header.indexOf("Due Year") + 1).value;
    assert.ok(parsed.results[0].value.dueDate.startsWith(`${year}-${month}-${day}T`));
});
