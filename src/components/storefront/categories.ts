import type { IconName } from "./Icon";

/** `slug` matches the category slug in the database, used by /shop?category= */
export const categories: {
  name: string;
  short: string;
  slug: string;
  icon: IconName;
  description: string;
  image: string;
}[] = [
  {
    name: "Electronic Components",
    short: "Parts",
    slug: "electronic-components",
    icon: "chip",
    description: "Resistors, ICs, capacitors, transistors and more.",
    image: "/images/electroniccomponent-img.jpg",
  },
  {
    name: "Speakers & Amplifiers",
    short: "Audio",
    slug: "speakers-amplifiers",
    icon: "speaker",
    description: "Audio equipment, speakers and accessories.",
    image: "/images/headset-img.jpg",
  },
  {
    name: "Fans & Spare Parts",
    short: "Fans",
    slug: "fans-spare-parts",
    icon: "fan",
    description: "Stand fans, ceiling fans, motors and replacement parts.",
    image: "/images/fanparts-img.jpg",
  },
  {
    name: "Home Appliances",
    short: "Home",
    slug: "home-appliances",
    icon: "appliance",
    description: "Irons, toasters, ovens and everyday appliances.",
    image: "/images/homeappliances-img.jpg",
  },
  {
    name: "Cables & Connectors",
    short: "Cables",
    slug: "cables-connectors",
    icon: "plug",
    description: "Cables, jacks, adapters and useful connectors.",
    image: "/images/cablesconnectors-img.jpg",
  },
  {
    name: "Computer Accessories",
    short: "Computer",
    slug: "computer-accessories",
    icon: "keyboard",
    description: "Keyboards, mice and other computer accessories.",
    image: "/images/keyboard-img.jpg",
  },
];
