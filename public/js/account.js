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
  let register = !localStorage.hasAccount;
  function mode() {
    $("#submitAccount").value = register ? "register" : "login";
    $("#submitAccount").textContent = register
      ? "Zarejestruj się"
      : "Zaloguj się";
    $("#switchAccount").textContent = register
      ? "Masz już konto? Zaloguj się"
      : "Pierwszy raz? Zarejestruj się";
    $("#accountHint").textContent = register
      ? "Pierwszy raz? Najpierw załóż konto, żeby grać w turniejach i zapisywać wyniki."
      : "Witaj ponownie! Wpisz swój nick i PIN.";
    $("#nick").placeholder = register
      ? "Wybierz nick · 3–16 znaków"
      : "Twój nick";
    $("#pin").placeholder = register
      ? "Ustal PIN · 4 cyfry"
      : "Twój PIN · 4 cyfry";
    $("#pin").autocomplete = register ? "new-password" : "current-password";
    $("#problem").textContent = "";
  }
  mode();
  $("#switchAccount").onclick = () => {
    register = !register;
    mode();
    $("#nick").focus();
  };
  function enter(user, restored = false) {
    if (user.id) localStorage.hasAccount = "yes";
    player = user;
    auth.reset();
    auth.hidden = true;
    $("#logout").hidden = false;
    ready(user, restored);
  }
  $("#logout").onclick = async () => {
    if (player.id) await api("/logout", {});
    localStorage.removeItem("session");
    location.assign(
      location.pathname.startsWith("/t/") ? location.pathname : "/",
    );
  };
  auth.onsubmit = async (e) => {
    e.preventDefault();
    const nick = $("#nick").value.trim();
    try {
      if (e.submitter?.value === "guest")
        return enter({ nick: nick || "Gość" });
      const data = await api("/" + $("#submitAccount").value, {
        nick,
        pin: $("#pin").value,
      });
      localStorage.session = data.token;
      enter(await api("/me"));
    } catch (err) {
      $("#problem").textContent = err.message;
    }
  };
  if (localStorage.session) {
    try {
      return enter(await api("/me"), true);
    } catch (err) {
      $("#problem").textContent = err.message;
    }
  }
  auth.hidden = false;
}
export const guestId = () =>
  (localStorage.guestId ??= Array.from(
    crypto.getRandomValues(new Uint32Array(4)),
  ).join("-"));
export const trainingReport = () => api("/training", { guest: guestId() });
