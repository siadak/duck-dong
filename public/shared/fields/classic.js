export default {
  id: "classic",
  name: "Klasyczne",
  description: "Granatowa plansza i przerywana linia.",
  free: true,
  palette: ["#12132e", "#414365"],
  draw({ box }) {
    box(0, 0, 480, 270, this.palette[0]);
  },
  animate() {},
  goal() {},
};
