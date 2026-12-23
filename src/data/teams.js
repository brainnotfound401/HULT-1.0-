import violet from "../assets/violet.jpg";
import orange from "../assets/orange.jpg";
import green from "../assets/green.jpg";
const person = (role, photo, name = "Name Here") => ({ name, role, photo });
// Change names, roles and photos here. Each inner list is one row (1, 2 or 3 cards).
export const teams = [
  {
    title: "Office",
    rows: [
      [person("President", violet)],
      [person("Vice President", orange), person("General Secretary", green)],
      [person("Treasurer", green), person("Joint Secretary", violet), person("Campus Director", orange)],
    ],
  },
  {
    title: "Events",
    rows: [
      [person("Events Head", orange), person("Events Co Head", violet)],
      [person("Coordinator", violet), person("Coordinator", green), person("Coordinator", orange)],
    ],
  },
  {
    title: "Management",
    rows: [
      [person("Management Head", green), person("Management Co Head", orange)],
      [person("Manager", orange), person("Manager", violet), person("Manager", green)],
    ],
  },
];
