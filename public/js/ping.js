export const pingColor = (ms) =>
  ms == null ? "#aaa" : ms < 60 ? "#63f897" : ms < 120 ? "#ffdb58" : "#ff5977";
