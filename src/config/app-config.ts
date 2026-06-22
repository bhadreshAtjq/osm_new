import packageJson from "../../package.json";

const currentYear = new Date().getFullYear();

export const APP_CONFIG = {
  name: "OSM",
  version: packageJson.version,
  copyright: `© ${currentYear}, OSM.`,
  meta: {
    title: "OSM — Online Script Management",
    description: "Online Script Management system for exam evaluation workflows.",
  },
};
