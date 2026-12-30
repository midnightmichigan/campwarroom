const L = require("./logic.js");
let pass = 0, fail = 0;
const t = (name, cond) => { cond ? pass++ : (fail++, console.log("FAIL", name)); };
const camps = [
  { name:"Nature Camp", kid:"Mia", start:"2027-06-14", end:"2027-06-18", regOpen:"2027-01-15T09:00", cost:350, deposit:100, priority:1, scarcity:5, status:"planned" },
  { name:"Art Camp", kid:"Mia", start:"2027-06-16", end:"2027-06-20", regOpen:"2027-01-15T09:00", cost:300, deposit:50, priority:2, scarcity:2, status:"planned" },
  { name:"Soccer Camp", kid:"Leo", start:"2027-06-14", end:"2027-06-18", regOpen:"2027-01-10T08:00", cost:200, deposit:50, priority:1, scarcity:3, status:"planned" },
  { name:"Lake Camp", kid:"Mia", start:"2027-07-12", end:"2027-07-16", regOpen:"2027-02-01T09:00", cost:500, deposit:150, priority:1, scarcity:4, status:"registered" },
];
t("overlap same week", L.weeksOverlap(camps[0], camps[1]) === true);
t("no overlap diff month", L.weeksOverlap(camps[0], camps[3]) === false);
const conf = L.findConflicts(camps);
t("double-booked found", conf.some(c => c.type === "double-booked" && c.kid === "Mia"));
t("sibling-split found", conf.some(c => c.type === "sibling-split"));
const order = L.registrationOrder(camps);
t("order earliest first", order[0].name === "Soccer Camp");
t("order tie priority", order[1].name === "Nature Camp" && order[2].name === "Art Camp");
t("registered excluded from order", !order.some(c => c.name === "Lake Camp"));
const b = L.budget(camps);
t("budget total", b.total === 1350);
t("deposits exclude registered", b.deposits === 200);
t("urgency open-now", L.urgency(camps[0], new Date("2027-01-20")) === "open-now");
t("urgency this-week", L.urgency(camps[0], new Date("2027-01-10")) === "this-week");
t("fallback non-overlap only", JSON.stringify(L.fallbacks(camps[0], camps)) === JSON.stringify(["Lake Camp"]));
const ics = L.toICS(camps);
t("ics has 3 events", (ics.match(/BEGIN:VEVENT/g) || []).length === 3);
t("ics alarms", ics.includes("TRIGGER:-P7D") && ics.includes("TRIGGER:-PT1H"));
console.log(pass + " pass, " + fail + " fail");
process.exit(fail ? 1 : 0);
