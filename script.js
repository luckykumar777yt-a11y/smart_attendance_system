const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
let token = sessionStorage.getItem("token");
let students = [];

async function api(action, body = {}) {
  const res = await fetch(API_URL, { method: "POST", body: JSON.stringify({ ...body, action, token }) });
  const out = await res.json();
  if (!out.ok) {
    if (out.auth === false) signOut();
    throw new Error(out.error);
  }
  return out;
}

// Runs a task, shows any error, and blocks double taps
async function run(button, task) {
  if (button) button.disabled = true;
  try { await task(); }
  catch (e) { alert(e.message); }
  finally { if (button) button.disabled = false; }
}

function showApp(on) { $("#login").hidden = on; $("#app").hidden = !on; }
function signOut() { sessionStorage.clear(); token = null; students = []; showApp(false); }

function el(tag, text, onclick) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (onclick) node.onclick = () => run(node, onclick);
  return node;
}

async function load() {
  const data = await api("data");
  students = data.students;
  $$(".dept-list").forEach((list) => {
    const old = list.value;
    list.replaceChildren(new Option(list.dataset.all || "Select department", ""));
    data.departments.forEach((d) => list.add(new Option(d, d)));
    list.value = data.departments.includes(old) ? old : "";
  });
  $("#deptItems").replaceChildren(...data.departments.map((d) => {
    const li = el("li", d);
    li.append(el("button", "Delete", async () => {
      if (!confirm("Delete " + d + "?")) return;
      await api("removeDept", { name: d });
      await load();
    }));
    return li;
  }));
  showStudents();
}

function showStudents() {
  const dept = $("#dashDept").value;
  $("#total").textContent = students.filter((s) => !dept || s.dept === dept).length;
  $("#studentList").replaceChildren(...students.map((s) => {
    const li = el("li", `${s.name} (${s.regNo}), ${s.dept}, ${s.year}`);
    const view = el("button", "View photo", async () => {
      const { photo } = await api("photo", { regNo: s.regNo });
      const img = new Image(120);
      img.src = "data:image/jpeg;base64," + photo;
      view.replaceWith(img);
    });
    li.append(view, el("button", "Delete student", async () => {
      if (!confirm("Delete " + s.name + " and the photo?")) return;
      await api("removeStudent", { regNo: s.regNo });
      await load();
    }));
    return li;
  }));
}

// Makes the photo small (600px JPEG) before upload
async function shrink(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width * scale;
  canvas.height = bitmap.height * scale;
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8).split(",")[1];
}

$("#loginForm").onsubmit = (e) => {
  e.preventDefault();
  const form = e.target;
  run(e.submitter, async () => {
    const out = await api("login", Object.fromEntries(new FormData(form)));
    token = out.token;
    sessionStorage.setItem("token", token);
    form.reset();
    showApp(true);
    await load();
  });
};

$("#studentForm").onsubmit = (e) => {
  e.preventDefault();
  const form = e.target;
  run(e.submitter, async () => {
    const body = Object.fromEntries(new FormData(form));
    body.photo = await shrink(body.photo);
    body.consent = form.consent.checked;
    $("#formMsg").textContent = "Saving...";
    try {
      await api("register", body);
      form.reset();
      $("#photoPreview").hidden = true;
      $("#formMsg").textContent = "Student saved.";
      await load();
    } catch (err) {
      $("#formMsg").textContent = err.message;
    }
  });
};

$('[name="photo"]').onchange = (e) => {
  const file = e.target.files[0];
  $("#photoPreview").hidden = !file;
  if (file) $("#photoPreview").src = URL.createObjectURL(file);
};

$("#addDept").onclick = (e) => run(e.target, async () => {
  await api("addDept", { name: $("#newDept").value });
  $("#newDept").value = "";
  await load();
});

$("#passForm").onsubmit = (e) => {
  e.preventDefault();
  const form = e.target;
  run(e.submitter, async () => {
    await api("changePassword", Object.fromEntries(new FormData(form)));
    form.reset();
    alert("Password changed. Sign in again.");
    signOut();
  });
};

$("#exitBtn").onclick = signOut;
$("#dashDept").onchange = showStudents;

function showPage(id) {
  $$(".page").forEach((p) => (p.hidden = p.id !== id));
  $$("nav button").forEach((b) => b.classList.toggle("active", b.dataset.page === id));
  window.scrollTo(0, 0);
}
$$("nav button").forEach((b) => (b.onclick = () => showPage(b.dataset.page)));

function updateClock() {
  const now = new Date();
  $("#clock").textContent = now.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  $("#session").textContent = now.getHours() < 12 ? "Morning" : "Afternoon";
}
updateClock();
setInterval(updateClock, 30000);

if (token) { showApp(true); run(null, load); }
