export type ProductBadge = "new" | "sale" | "hot";

export interface ProductSpec {
  label: string;
  value: string;
  highlight?: boolean;
}

export interface Product {
  id: string;
  title: string;
  category: string;
  price: number;
  oldPrice?: number;
  images: string[];
  badges?: ProductBadge[];
  description: string;
  specs: ProductSpec[];
  rating: number;
  reviews: number;
  inStock: boolean;
  cardStyle?: "cover" | "contain-light" | "contain-dark";
}

export const CATEGORIES = [
  { id: "all", label: "Hammasi" },
  { id: "phones", label: "Smartfonlar" },
  { id: "laptops", label: "Noutbuklar" },
  { id: "accessories", label: "Aksessuarlar" },
  { id: "audio", label: "Audio" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export const PRODUCTS: Product[] = [
  {
    id: "iphone-13-pro",
    title: "iPhone 13 Pro",
    category: "phones",
    price: 8_736_937,
    oldPrice: 10_200_000,
    badges: ["new"],
    images: [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBgjC07hwJHQJEX22Pg5q0FYi3ZLbkJj5ZS26bopeZh9Kt3lnUQtAzNM3gvwJbv5Qpe-k5Q89X3UoXnv0892xcrp1oUfwhOBTYFOzxoXIuqmvpSIpgoTNulAIX_gXAj2lH-Eh6g2vjGelhlFqCJGcdUo9_CZdXi93xLzF9TLW6QqRWPWzhaKFqPV3BPxMnsa5ullNqTs2nRbWTjD87yc3DBvgPoZ5PBPODHd4W0xy28aitKp5bJNdp65-DgRAxeumdtgI4oWD7PEtsU",
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAJ6JMAcAkr5DU8amUNRnwlH0LmSDjM0sGnj6MdxwaeHxCPBgnDgoy6Qz6Qge2elQ3KxdleA80FaSD3WvH9c7GRz7Fg-iIg1EMWWGR61lvKPbzvCIVQO8WJjVGjS7c-kYHhZnIl3coJcJ3DpitZaPjFBWEI8WP7suYlI4smUIvrr5upx50ZD_CGblr-K8O9pQYnXxDJA0iUcJO216_e2jOZPVfKd0EzUfL3gvru4TFXHoD9dGqFzXXTzmh0ta-PrEM-2L-_O4RYQWlL",
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCecauYDLgmZsbpUFoRYj6_NUfmZAqTJAdZ4A-NHJ4RuvC-g7vZ5lJ5iO1e9G0p4Ld_kKSm-5HHwr_1L3j9vaImo5WNZAG3QYD0fzz368e8mlD1efC81nHC2OyCwktLso3_VjRyCogIUHvTuciJjEANuNf5m9GiNU1qocIzfn2e7aWAdrtnT7h1queAjdYDtC8mI3t3-GCMJFB2tTkPPt1g62TifoHjiXe0q0Xh4hg86_AHNVy_y3c06CxUlMycjqI7vE4phWlZ3BtD",
    ],
    description:
      "iPhone 13 Pro. Apple tomonidan ishlab chiqilgan eng qudratli kamerasiz tizim. 120 Gts gacha yangilanish tezligiga ega ProMotion texnologiyasiga ega Super Retina XDR displeyi. A15 Bionic chipi — dunyodagi eng tezkor smartfon chipi.",
    specs: [
      { label: "Xotira", value: "256 GB" },
      { label: "Rang", value: "Sierra Blue" },
      { label: "Ekran", value: '6.1" Super Retina XDR' },
      { label: "Batareya holati", value: "100%", highlight: true },
    ],
    rating: 4.9,
    reviews: 1284,
    inStock: true,
    cardStyle: "cover",
  },
  {
    id: "iphone-17-pro-1tb",
    title: "iPhone 17 Pro 1TB",
    category: "phones",
    price: 17_621_010,
    images: [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuC1SJT9ELW5MwlDvSAE5RLyxr58JOyP8deBmUzBrsFHEVftaQgNi3NAPUHSP1IEEcfqILi4RqhtuFVfBnMSdt9Kv9mrCd2tJTi2HxljCFFOCjQfxlp5HkrDFgo7LIBFsQyJljzxKzuWjJTo47nEA72wctDlYnoDrIFxrDF2X49cwQLMFgBN3NEIyzgkAoYH_1vxLigB1FnRdZlyQudh9JMyTCwp9RwKzXO_P4cmqpDBQ4CBDIy_ePQfzWyyKyLWUxdzWGpKfJ9kYpPg",
      "https://lh3.googleusercontent.com/aida-public/AB6AXuATPMyzl81fK48Ejk8DE4KXAF-9U7mWxq7XsUJ6sTD7BaRXFZw7T7QK-HkSpeHYETHUx_hZjybPp5ryuWo5xA8rcIPSyDkHbIxIbecxrkUf77zAK0U_RfPCdqlokkk2OmsJM2EkEFIStu3d2jgFN_dhOp9MTuWX3FgW0UHdb51VoR9-z_befTOu8oUcPZ3MF8-gKdnWuPJ_b3w7ZSE_bi2Ie5R-vMsiy6QL7kdLlZLkExFzphd8rYC8qya2wDGjBTiVshkqpM9EhjGK",
    ],
    description:
      "iPhone 17 Pro — yangi avlod titan korpus, 1TB xotira va tezroq A19 Pro chipi bilan. Professional fotografiya va video uchun yaratilgan.",
    specs: [
      { label: "Xotira", value: "1 TB" },
      { label: "Rang", value: "Cosmic Orange" },
      { label: "Ekran", value: '6.3" ProMotion OLED' },
      { label: "Chip", value: "A19 Pro" },
    ],
    rating: 4.8,
    reviews: 412,
    inStock: true,
    cardStyle: "cover",
  },
  {
    id: "ozct-17-max",
    title: "OZCT 17 Max",
    category: "laptops",
    price: 2_970_000,
    images: [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuA1UempEVrqH7f3ap4u9kOGmldURfjL0W20CzFsqNyjN3xiuh2zelx-VZUDAnYXQUzyU2X84yiv_dLx6JjsYfqZIQvXNRmswiEirzeU-2PBJtrbErTk9gSHRBvBJIHSN3HMmetmyVAdNjUa42KVM_PVE5UDm9sLP17g5CuS09wNa2GmByyiZZ807e8sGj9B7ZTVlAU6NTTC1L-0sFQBwqRzxZLFghtkAqK4Zx5Dc26Aum0iK63V8azFk4yuMj-Y9mlwmYNWBSBX-k-P",
    ],
    description:
      "OZCT 17 Max — universal tablet va klaviatura to'plami. Onlayn uchrashuvlar, dizayn va kontent yaratish uchun ideal.",
    specs: [
      { label: "Ekran", value: '11" AMOLED' },
      { label: "Batareya", value: "10 soat" },
      { label: "Klaviatura", value: "Magnetik dock" },
    ],
    rating: 4.6,
    reviews: 198,
    inStock: true,
    cardStyle: "contain-light",
  },
  {
    id: "airpods-pro-2",
    title: "AirPods Pro 2",
    category: "audio",
    price: 2_980_000,
    oldPrice: 3_400_000,
    badges: ["sale"],
    images: [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDBmlfSEpYMyCegmt0JsJ1Nv1JQ0cIL4gYvM7t51Yo25_e9RRLGs9goZJZnvN81xgbENYbN0mZDfF0Pqm3zhLB8NaQYXqOwgT9nvkeawrksDFMk2ZDsYo6HbshSD4sTA2pz36zmAi7UYQvw0m1C1JLSvMizraCQLP9QqBb8ivU_ba4Sv_8DRCYGTMxh5xGg4I6uPPyXO5b0oMJePtjuFzXAtDoeluhk-_YafdiOuIjaJkJuCo0DE4p6gu1AXyy8HZ270r6wqUpU0aNK",
    ],
    description:
      "AirPods Pro 2 — yangi avlod aktiv shovqin bostirish va adaptiv audio bilan. MagSafe charging case.",
    specs: [
      { label: "Bluetooth", value: "5.3" },
      { label: "ANC", value: "Aktiv" },
      { label: "Case", value: "MagSafe" },
    ],
    rating: 4.9,
    reviews: 5210,
    inStock: true,
    cardStyle: "contain-light",
  },
  {
    id: "wireless-earbuds-x",
    title: "Wireless Earbuds X",
    category: "audio",
    price: 590_000,
    badges: ["hot"],
    images: [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDOWg8VbpMNDP8hRDXH5sRaLZwfvAJWnYMGjzWddOGfknQ7yemBbn84M_05qy3WcOJHJrmo_tbPDTH8677y5knaMIct600tG39jYo1b_oiwrPHFNw5eusF6QStKsOq3Tlj-ny6wq86CJJXYfqXTR1h_n1OnjdmOpup4xohT3CAm7Pgrf8kHPsjXFud-D",
    ],
    description:
      "Bluetooth 5.0 simsiz quloqchinlar, touch boshqaruv, tez quvvatlash texnologiyasi.",
    specs: [
      { label: "Bluetooth", value: "5.0" },
      { label: "Batareya", value: "24 soat (case bilan)" },
      { label: "IP", value: "IPX4" },
    ],
    rating: 4.4,
    reviews: 832,
    inStock: true,
    cardStyle: "contain-dark",
  },
  {
    id: "premium-headphones-v2",
    title: "Premium Wireless Headphones V2",
    category: "audio",
    price: 1_250_000,
    images: [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDXxAiJoSUDqcr1oUbtmS22Zo3Gy9g9Z-6XFv4YcrK4dQmF4EGOR2G0cH0HlI9G-b2gpDTbLqyboCXO_jTzcwxTlyUJAIZKuirY5VgAt3Js9vVQnMIml85UrHlwC-Xep1V1cHdtTr-Phc4qX_Dd11pEb0UX9YVTN4HQTAwkOGDRSXqBatWScemhu_2zTg5X3z1hVG-OiEctzYMnNcIOe3sN6MRld90vhgvy-SZFDoTKwibrDIwFA5tyZdUEJvdr9F2cupSbFgHqLPf9",
    ],
    description:
      "Studio sifatli noise-cancelling quloqchinlar. 40 soat batareya, premium materiallar.",
    specs: [
      { label: "Drayverlar", value: "40 mm" },
      { label: "Batareya", value: "40 soat" },
      { label: "ANC", value: "Hybrid" },
    ],
    rating: 4.7,
    reviews: 1102,
    inStock: true,
    cardStyle: "contain-light",
  },
];

export function getProduct(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}
