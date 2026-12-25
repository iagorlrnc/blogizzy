import type { TiptapNode } from "./content/render";

export interface SocialLink {
  label: string;
  url: string;
}

export interface SiteSettings {
  siteTitle: string;
  /** Assinatura exibida abaixo do nome do blog; vazia, some do topo. */
  siteByline: string;
  siteSubtitle: string;
  authorName: string;
  aboutText: string;
  aboutPhotoUrl: string;
  socialLinks: SocialLink[];
  aboutPageJson: TiptapNode | null;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  siteTitle: "Blog da Izzy",
  siteByline: "por Izzy",
  siteSubtitle: "cultura, moda, música e livros, com novidades e dicas para quem acompanha",
  authorName: "Izzy",
  aboutText: "Um espaço para compartilhar novidades, dicas e recomendações de cultura, moda, música e livros com quem acompanha.",
  aboutPhotoUrl: "",
  socialLinks: [],
  aboutPageJson: null,
};

export const SETTINGS_KEYS = Object.keys(DEFAULT_SETTINGS) as (keyof SiteSettings)[];
