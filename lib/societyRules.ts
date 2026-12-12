// GeekFon Society rules (canon-geekfon-album-model society_rules: "A clear published list of rules; no hate music.
// Break them and the account is removed."). DRAFT v1, written 2026-12-10 for Sean's approval. Every application
// stores the version it agreed to (gfs_society_applications.rules_version), so a change here is a new version.
export const SOCIETY_RULES_VERSION = "2026-12-10-draft1";

export const SOCIETY_RULES: { title: string; body: string }[] = [
  { title: "No hate music", body: "Nothing that attacks people for their race, religion, gender, sexuality, disability or where they come from. Not in songs, art, posts or chat." },
  { title: "Share what is yours", body: "Upload only work you made or have the rights to. No other artist's voice, name or face without their permission." },
  { title: "Label it honestly", body: "Say how the work was made: with AI, by hand (labeled Human), or both." },
  { title: "Be good to each other", body: "Critique the work, not the person. No harassment, threats or spam." },
  { title: "Keep it real", body: "One account per person. No fake streams, no bought votes in the Underground." },
  { title: "Break the rules, lose the seat", body: "Breaking these rules gets the account removed." },
];
