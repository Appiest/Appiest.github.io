import type { Icon } from "@phosphor-icons/react";
import { Article, BaseballCap, Drop, Eyeglasses, Monitor, Metronome, PawPrint, Ruler, VectorTwo } from "@phosphor-icons/react/ssr";

export type Project = {
  name: string;
  description: string;
  path: string;
  icon: Icon;
};

export const projects: Project[] = [
  {
    name: "Standard Physics",
    description: "Our class pitch for an iPhone scan that finds a small shop’s ADA problems for $5, before a lawsuit does.",
    path: "/standard-physics/",
    icon: Ruler,
  },
  {
    name: "OySir",
    description: "My pitch for a fragrance bottle shaped like an oyster, where you press the pearl to spray. Inspired by “Our Time” from Merrily We Roll Along.",
    path: "/oysir/",
    icon: Drop,
  },
  {
    name: "Linear algebra, one idea a morning",
    description: "Short animated lessons and notes that walk through a full linear algebra course, one concept per day.",
    path: "/teach-linalg/",
    icon: VectorTwo,
  },
  {
    name: "AI research, one paper a morning",
    description: "Daily plain-English briefs on the papers that built modern AI, then the frontier.",
    path: "/papers/",
    icon: Article,
  },
  {
    name: "Understudy",
    description: "Our Blue Ocean Strategy pitch for AI glasses that learn from a store’s best employee and coach new hires during real shifts.",
    path: "/understudy/",
    icon: Eyeglasses,
  },
  {
    name: "James’s practice planner",
    description: "A weekly music practice planner that syncs between James’s phone and laptop.",
    path: "/james/",
    icon: Metronome,
  },
  {
    name: "Real or Scam? with Pawnzy",
    description: "A Duolingo-style lesson concept for a USC class, where Pawnzy the raccoon learns to spot scam texts in 10 questions.",
    path: "/duolingo-if/",
    icon: PawPrint,
  },
  {
    name: "Cloak",
    description: "Our pitch for a cap that stops cameras and microphones from recording the person wearing it.",
    path: "/cloak/",
    icon: BaseballCap,
  },
  {
    name: "Black screen",
    description: "A plain black page. Press F or double-click to go fullscreen.",
    path: "/blackscreen/",
    icon: Monitor,
  },
];
