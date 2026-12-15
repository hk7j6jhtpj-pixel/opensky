const { ipcRenderer } = require("electron");
ipcRenderer.once(
  "binding",
  (_, key) => (document.getElementById("shortcut").textContent = key),
);
ipcRenderer.once("proposal", async (_, data) => {
  document.documentElement.lang = data.locale;
  for (const key of [
    "title",
    "action",
    "details",
    "count",
    "shortcut",
    "allow",
    "cancel",
    "note",
  ])
    document.getElementById(key).textContent = data[key];
  if (data.picture) {
    const image = document.getElementById("preview");
    image.src = data.picture;
    image.hidden = false;
    try {
      await image.decode();
      if (data.marker) {
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0);
        context.beginPath();
        context.arc(data.marker.x, data.marker.y, 8, 0, Math.PI * 2);
        context.lineWidth = 5;
        context.strokeStyle = "white";
        context.stroke();
        context.lineWidth = 3;
        context.strokeStyle = "#145aff";
        context.stroke();
        image.src = canvas.toDataURL();
        await image.decode();
      }
    } catch {
      ipcRenderer.send("opensky:review", false);
      return;
    }
  }
  // Long text stays blocked until its last line has been on screen.
  const details = document.getElementById("details");
  const allow = document.getElementById("allow");
  const hint = document.getElementById("scroll");
  const seen = () =>
    details.scrollTop + details.clientHeight >= details.scrollHeight - 2;
  const shown = seen();
  if (!shown) {
    allow.disabled = true;
    hint.textContent = data.scroll;
    const check = () => {
      if (!seen()) return;
      details.removeEventListener("scroll", check);
      allow.disabled = false;
      hint.textContent = "";
      ipcRenderer.send("opensky:scrolled");
    };
    details.addEventListener("scroll", check);
  }
  ipcRenderer.send("opensky:painted", shown);
  for (const id of ["allow", "cancel"]) {
    document.getElementById(id).onclick = (event) => {
      if (event.isTrusted && !event.currentTarget.disabled)
        ipcRenderer.send("opensky:review", id === "allow");
    };
  }
});
