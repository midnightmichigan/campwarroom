// CampWarRoom core logic — pure functions, testable in Node and browser.
(function (root) {
  function parseDate(s) { const d = new Date(s + "T00:00:00"); return isNaN(d) ? null : d; }
  function weeksOverlap(a, b) {
    const as = parseDate(a.start), ae = parseDate(a.end), bs = parseDate(b.start), be = parseDate(b.end);
    if (!as || !ae || !bs || !be) return false;
    return as <= be && bs <= ae;
  }
  // Conflicts: same kid double-booked overlapping sessions; sibling same-week different camps = logistics flag.
  function findConflicts(camps) {
    const out = [];
    for (let i = 0; i < camps.length; i++) for (let j = i + 1; j < camps.length; j++) {
      const a = camps[i], b = camps[j];
      if (!weeksOverlap(a, b)) continue;
      if (a.kid === b.kid) out.push({ type: "double-booked", a: a.name, b: b.name, kid: a.kid,
        msg: a.kid + " is double-booked: " + a.name + " overlaps " + b.name + ". Pick one or move a session." });
      else out.push({ type: "sibling-split", a: a.name, b: b.name, kid: a.kid + " + " + b.kid,
        msg: a.kid + " (" + a.name + ") and " + b.kid + " (" + b.name + ") are at different camps the same week — plan two drop-offs." });
    }
    return out;
  }
  // Registration order: earliest opening first; ties broken by priority (1=highest), then scarcity.
  function registrationOrder(camps) {
    return camps.filter(c => c.status !== "registered" && c.status !== "dropped")
      .slice().sort((a, b) => {
        const d = new Date(a.regOpen) - new Date(b.regOpen);
        if (d) return d;
        if ((a.priority||3) !== (b.priority||3)) return (a.priority||3) - (b.priority||3);
        return (b.scarcity||0) - (a.scarcity||0);
      });
  }
  function budget(camps) {
    const live = camps.filter(c => c.status !== "dropped");
    const total = live.reduce((s, c) => s + (+c.cost || 0), 0);
    const deposits = live.filter(c => c.status !== "registered").reduce((s, c) => s + (+c.deposit || 0), 0);
    const dueAtReg = deposits;
    return { total, deposits, dueAtReg, count: live.length };
  }
  function daysUntil(iso, now) {
    const ms = new Date(iso) - (now || new Date());
    return Math.ceil(ms / 86400000);
  }
  function urgency(camp, now) {
    const d = daysUntil(camp.regOpen, now);
    if (camp.status === "registered") return "registered";
    if (d < 0) return "open-now";
    if (d <= 1) return "tomorrow";
    if (d <= 7) return "this-week";
    if (d <= 30) return "this-month";
    return "later";
  }
  // Fallback chain: for each camp, same-kid non-overlapping alternatives ranked by priority.
  function fallbacks(camp, camps) {
    return camps.filter(c => c !== camp && c.kid === camp.kid && c.status !== "dropped" && !weeksOverlap(camp, c))
      .sort((a, b) => (a.priority||3) - (b.priority||3)).map(c => c.name);
  }
  function icsEscape(s) { return String(s||"").replace(/\\/g,"\\\\").replace(/;/g,"\\;").replace(/,/g,"\\,").replace(/\n/g,"\\n"); }
  function toICS(camps) {
    const stamp = new Date().toISOString().replace(/[-:]/g,"").split(".")[0] + "Z";
    let out = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//CampWarRoom//EN\r\n";
    registrationOrder(camps).forEach((c, i) => {
      const dt = new Date(c.regOpen).toISOString().replace(/[-:]/g,"").split(".")[0] + "Z";
      out += "BEGIN:VEVENT\r\nUID:campwarroom-" + i + "-" + dt + "@midnightmichigan\r\nDTSTAMP:" + stamp +
        "\r\nDTSTART:" + dt + "\r\nSUMMARY:" + icsEscape("REGISTER: " + c.name + " for " + c.kid) +
        "\r\nDESCRIPTION:" + icsEscape("Registration opens. Deposit due: $" + (c.deposit||0) + ". Total: $" + (c.cost||0) + ". " + (c.url||"")) +
        "\r\nBEGIN:VALARM\r\nTRIGGER:-P7D\r\nACTION:DISPLAY\r\nDESCRIPTION:Camp registration in 7 days\r\nEND:VALARM" +
        "\r\nBEGIN:VALARM\r\nTRIGGER:-P1D\r\nACTION:DISPLAY\r\nDESCRIPTION:Camp registration tomorrow\r\nEND:VALARM" +
        "\r\nBEGIN:VALARM\r\nTRIGGER:-PT1H\r\nACTION:DISPLAY\r\nDESCRIPTION:Camp registration in 1 hour — be logged in\r\nEND:VALARM" +
        "\r\nEND:VEVENT\r\n";
    });
    return out + "END:VCALENDAR\r\n";
  }
  const api = { weeksOverlap, findConflicts, registrationOrder, budget, daysUntil, urgency, fallbacks, toICS };
  if (typeof module !== "undefined") module.exports = api; else root.CampLogic = api;
})(typeof window !== "undefined" ? window : globalThis);
