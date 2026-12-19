import { avatar } from "./avatar.js";
export function creditDuck() {
  const walker = document.querySelector("#walker");
  avatar(walker.querySelector("canvas").getContext("2d"), {}, 0, 0, false);
  function show() {
    if (walker.hidden || document.hidden || walker.classList.contains("walk"))
      return;
    walker.classList.add("walk");
    setTimeout(() => walker.classList.remove("walk"), 3600);
  }
  function schedule() {
    setTimeout(
      () => {
        show();
        schedule();
      },
      20000 + Math.random() * 20000,
    );
  }
  document.querySelector("#author").addEventListener("mouseenter", show);
  schedule();
  return walker;
}
