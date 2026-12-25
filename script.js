// Phase 1: screen design only. Nothing is saved or sent anywhere.
const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

// Starting department names (Phase 2 loads them from Google Sheets)
const departments = ["BSc IT", "MSc IT", "BCA", "BSc CS", "Other"];

$$(".dept-list").forEach((list) => {
  list.add(new Option(list.dataset.all || "Select department", ""));
  departments.forEach((d) => list.add(new Option(d, d)));
});
departments.forEach((d) => {
  const li = document.createElement("li");
  li.textContent = d;
  $("#deptItems").append(li);
});

function showPage(id) {
  $$(".page").forEach((p) => (p.hidden = p.id !== id));
  $$("nav button").forEach((b) => b.classList.toggle("active", b.dataset.page === id));
  window.scrollTo(0, 0);
}
$$("nav button").forEach((b) => (b.onclick = () => showPage(b.dataset.page)));

$("#previewBtn").onclick = () => { $("#login").hidden = true; $("#app").hidden = false; };
$("#exitBtn").onclick = () => location.reload();

function updateClock() {
  const now = new Date();
  $("#clock").textContent = now.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  // Display only. Attendance will use the server's time.
  $("#session").textContent = now.getHours() < 12 ? "Morning" : "Afternoon";
}
updateClock();
setInterval(updateClock, 30000);

$('[name="photo"]').onchange = (e) => {
  const file = e.target.files[0];
  const img = $("#photoPreview");
  img.hidden = !file;
  if (file) img.src = URL.createObjectURL(file);
};

$("#studentForm").onsubmit = (e) => {
  e.preventDefault();
  $("#formMsg").textContent = "Form is filled correctly. Nothing was saved (saving comes in Phase 2).";
};
