const $ = (q) => document.querySelector(q);
export async function api(path, body) {
  const res = await fetch(path, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + (localStorage.session || ""),
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.error || "Błąd serwera");
  return data;
}
export let player;
export async function account(ready) {
  const auth = $("#auth");
  function enter(user) {
    player = user;
    auth.reset();
    auth.hidden = true;
    $("#logout").hidden = false;
    ready(user);
  }
  $("#logout").onclick = async () => {
    if (player.id) await api("/logout", {});
    localStorage.removeItem("session");
    location.assign("/");
  };
  auth.onsubmit = async (e) => {
    e.preventDefault();
    const nick = $("#nick").value.trim();
    try {
      if (e.submitter.value === "guest") return enter({ nick: nick || "Gość" });
      const data = await api("/" + e.submitter.value, {
        nick,
        pin: $("#pin").value,
      });
      localStorage.session = data.token;
      enter(data.player);
    } catch (err) {
      $("#problem").textContent = err.message;
    }
  };
  if (localStorage.session) {
    try {
      return enter(await api("/me"));
    } catch (err) {
      $("#problem").textContent = err.message;
    }
  }
  auth.hidden = false;
}
