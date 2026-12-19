import classic from "./classic.js";
import bayern from "./bayern.js";
import beach from "./beach.js";
import prison from "./prison.js";
import jungle from "./jungle.js";
import space from "./space.js";
import pond from "./pond.js";
import winter from "./winter.js";
export const fields = [
  classic,
  bayern,
  beach,
  prison,
  jungle,
  space,
  pond,
  winter,
];
export const fieldById = (id) => fields.find((f) => f.id === id) ?? classic;
