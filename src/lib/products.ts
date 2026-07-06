import createdWhite from "@/assets/created-tshirt-white.png.asset.json";
import createdBlack from "@/assets/created-tshirt-black.png.asset.json";
import linenWhite from "@/assets/linen-shirt-white.jpg.asset.json";
import linenBlack from "@/assets/linen-shirt-black.jpg.asset.json";
import linenGray from "@/assets/linen-shirt-gray.jpg.asset.json";
import linenGreen from "@/assets/linen-shirt-green.jpg.asset.json";
import adiRed from "@/assets/adidas-white-black-red.png.asset.json";
import adiBluePurple from "@/assets/adidas-white-black-blue-purple.png.asset.json";
import adiPurple from "@/assets/adidas-white-black-purple.jpg.asset.json";
import adiGreen from "@/assets/adidas-white-green-gray.jpg.asset.json";
import adiBlack from "@/assets/adidas-white-black.jpg.asset.json";
import pilWhite190 from "@/assets/prettyinlove-white-190.jpeg.asset.json";
import pilBlack190 from "@/assets/prettyinlove-black-190.jpeg.asset.json";
import pilWhite230 from "@/assets/prettyinlove-white-230.jpeg.asset.json";
import pilBlack230 from "@/assets/prettyinlove-black-230.jpeg.asset.json";
import porscheWhite from "@/assets/porsche-911-white.png.asset.json";
import fashionBlack from "@/assets/fashion-sneaker-black.png.asset.json";
import fashionWhiteBlue from "@/assets/fashion-sneaker-white-blue.png.asset.json";
import fashionWhiteOrange from "@/assets/fashion-sneaker-white-orange.png.asset.json";
import stripedBlack from "@/assets/striped-shirt-black.jpeg.asset.json";
import stripedWhite from "@/assets/striped-shirt-white.jpeg.asset.json";
import stripedGreen from "@/assets/striped-shirt-green.jpeg.asset.json";
import brooklynCream from "@/assets/Brooklyn_kepkasi_oq_rangsiz.jpeg.asset.json";
import brooklynBlack from "@/assets/Brooklyn_kepkasi_qora.jpeg.asset.json";
import brooklynBlue from "@/assets/Brooklyn_kepkasi_kok.jpeg.asset.json";
import brooklynKhaki from "@/assets/Brooklyn_kepkasi_xaki.jpeg.asset.json";
import crossbodyBlack from "@/assets/crossbody_black.jpeg.asset.json";
import crossbodyBrown from "@/assets/crossbody_brown.jpeg.asset.json";
import poloBlue from "@/assets/polo_blue.jpeg.asset.json";
import poloBlack from "@/assets/polo_black.jpeg.asset.json";
import poloWhite from "@/assets/polo_white.jpeg.asset.json";
import poloKhaki from "@/assets/polo_khaki.jpeg.asset.json";
import poloGray from "@/assets/polo_gray.jpeg.asset.json";
import spacexBlue from "@/assets/spacex_blue.jpeg.asset.json";
import spacexYellow from "@/assets/spacex_yellow.jpeg.asset.json";
import { assetUrl } from "@/lib/asset-url";

export type ProductBadge = "new" | "sale" | "hot" | "original" | "premium" | "cashback";

export interface ProductSpec {
  label: string;
  value: string;
  highlight?: boolean;
}

export interface ProductColor {
  name: string;
  hex: string;
  image: string;
  stock: number;
}

export interface Product {
  id: string;
  title: string;
  category: string;
  price: number;
  oldPrice?: number;
  images: string[];
  colors?: ProductColor[];
  sizes?: string[];
  badges?: ProductBadge[];
  description: string;
  specs: ProductSpec[];
  rating: number;
  reviews: number;
  inStock: boolean;
  cardStyle?: "cover" | "contain-light" | "contain-dark";
  /** Promo codes bundled inside the physical package (delivered to buyer offline). */
  bundledPromoCount?: number;
}

export const CATEGORIES = [
  { id: "all", label: "Hammasi" },
  { id: "tshirts", label: "Futbolkalar" },
  { id: "shirts", label: "Ko'ylaklar" },
  { id: "shoes", label: "Krossofkalar" },
  { id: "caps", label: "Kepkalar" },
  { id: "bags", label: "Sumkalar" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export const CASHBACK_RATE = 0.02;

export const DEFAULT_SIZES = ["M", "L", "XL", "XXL", "XXXL", "XXXXL", "5XL"] as const;
export const SHOE_SIZES = ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45"] as const;

const u = assetUrl;

export const PRODUCTS: Product[] = [
  {
    id: "created-tshirt",
    title: "Created erkaklar futbolkasi",
    category: "tshirts",
    price: 89_990,
    badges: ["new", "cashback"],
    images: [u(createdWhite.url), u(createdBlack.url)],
    colors: [
      { name: "Oq", hex: "#FFFFFF", image: u(createdWhite.url), stock: 5 },
      { name: "Qora", hex: "#111111", image: u(createdBlack.url), stock: 5 },
    ],
    sizes: [...DEFAULT_SIZES],
    description:
      "Created — 100% paxtadan tikilgan, oversize kesim, yumshoq va nafas oladigan mato. Har bir mahsulot ichida 2% keshbek uchun promokod mavjud.",
    specs: [
      { label: "Mato", value: "100% paxta" },
      { label: "Kesim", value: "Oversize" },
      { label: "Ranglar", value: "Oq, Qora" },
      { label: "O'lchamlar", value: "M — 5XL", highlight: true },
    ],
    rating: 4.9,
    reviews: 128,
    inStock: true,
    cardStyle: "contain-light",
    bundledPromoCount: 1,
  },
  {
    id: "linen-shirt",
    title: "Zig'ir erkaklar ko'ylagi",
    category: "shirts",
    price: 129_990,
    badges: ["premium", "cashback"],
    images: [u(linenWhite.url), u(linenBlack.url), u(linenGray.url), u(linenGreen.url)],
    colors: [
      { name: "Oq", hex: "#F5F5F5", image: u(linenWhite.url), stock: 5 },
      { name: "Qora", hex: "#111111", image: u(linenBlack.url), stock: 5 },
      { name: "Kulrang", hex: "#B5B5B5", image: u(linenGray.url), stock: 5 },
      { name: "Yashil", hex: "#6B8F71", image: u(linenGreen.url), stock: 5 },
    ],
    sizes: [...DEFAULT_SIZES],
    description:
      "Zig'ir tolasidan tikilgan yengil va nafas oladigan erkaklar ko'ylagi. Har bir qutida 2% keshbek promokodi.",
    specs: [
      { label: "Mato", value: "100% zig'ir" },
      { label: "Kesim", value: "Regular fit" },
      { label: "Ranglar", value: "4 xil rang" },
      { label: "O'lchamlar", value: "M — 5XL", highlight: true },
    ],
    rating: 4.8,
    reviews: 214,
    inStock: true,
    cardStyle: "contain-light",
    bundledPromoCount: 1,
  },
  {
    id: "adidas-adizero",
    title: "Adidas Adizero krossofkasi",
    category: "shoes",
    price: 399_990,
    badges: ["premium", "cashback"],
    images: [u(adiRed.url), u(adiBluePurple.url), u(adiPurple.url), u(adiGreen.url), u(adiBlack.url)],
    colors: [
      { name: "Oq/Qora/Qizil", hex: "#E63946", image: u(adiRed.url), stock: 4 },
      { name: "Oq/Qora/Ko'k-Binafsha", hex: "#3F2FBF", image: u(adiBluePurple.url), stock: 4 },
      { name: "Oq/Qora/Binafsha", hex: "#B266FF", image: u(adiPurple.url), stock: 4 },
      { name: "Oq/Yashil/Kulrang", hex: "#2FA39A", image: u(adiGreen.url), stock: 4 },
      { name: "Oq/Qora", hex: "#111111", image: u(adiBlack.url), stock: 4 },
    ],
    sizes: [...SHOE_SIZES],
    description:
      "Adidas Adizero — professional yugurish uchun Lightstrike Pro texnologiyasi bilan. Yengil, tez va zamonaviy. Har bir qutida keshbek promokodi.",
    specs: [
      { label: "Texnologiya", value: "Lightstrike Pro" },
      { label: "Ranglar", value: "5 xil variant" },
      { label: "O'lchamlar", value: "36 — 45", highlight: true },
      { label: "Sinf", value: "Original" },
    ],
    rating: 4.95,
    reviews: 342,
    inStock: true,
    cardStyle: "cover",
    bundledPromoCount: 1,
  },
  {
    id: "prettyinlove-190",
    title: "Prettyinlove futbolkasi (190 gr)",
    category: "tshirts",
    price: 79_990,
    badges: ["new", "cashback"],
    images: [u(pilBlack190.url), u(pilWhite190.url)],
    colors: [
      { name: "Qora (190g)", hex: "#111111", image: u(pilBlack190.url), stock: 6 },
      { name: "Oq (190g)", hex: "#FFFFFF", image: u(pilWhite190.url), stock: 6 },
    ],
    sizes: [...DEFAULT_SIZES],
    description:
      "Prettyinlove yengil 190 gr paxtadan tikilgan futbolka. Kundalik uslub uchun ideal. Ichida 2% keshbek promokodi.",
    specs: [
      { label: "Zichlik", value: "190 gr/m²" },
      { label: "Mato", value: "100% paxta" },
      { label: "Kesim", value: "Oversize" },
      { label: "O'lchamlar", value: "M — 5XL", highlight: true },
    ],
    rating: 4.8,
    reviews: 96,
    inStock: true,
    cardStyle: "cover",
    bundledPromoCount: 1,
  },
  {
    id: "prettyinlove-230",
    title: "Prettyinlove futbolkasi (230 gr)",
    category: "tshirts",
    price: 89_990,
    badges: ["premium", "cashback"],
    images: [u(pilBlack230.url), u(pilWhite230.url)],
    colors: [
      { name: "Qora (230g)", hex: "#111111", image: u(pilBlack230.url), stock: 6 },
      { name: "Oq (230g)", hex: "#FFFFFF", image: u(pilWhite230.url), stock: 6 },
    ],
    sizes: [...DEFAULT_SIZES],
    description:
      "Prettyinlove qalinroq 230 gr premium paxtadan futbolka. Yaxshi tushish va bardoshli. Ichida 2% keshbek promokodi.",
    specs: [
      { label: "Zichlik", value: "230 gr/m²" },
      { label: "Mato", value: "100% premium paxta" },
      { label: "Kesim", value: "Oversize" },
      { label: "O'lchamlar", value: "M — 5XL", highlight: true },
    ],
    rating: 4.9,
    reviews: 74,
    inStock: true,
    cardStyle: "cover",
    bundledPromoCount: 1,
  },
  {
    id: "porsche-911-tshirt",
    title: "911 Porsche erkaklar futbolkasi",
    category: "tshirts",
    price: 68_990,
    badges: ["new", "cashback"],
    images: [u(porscheWhite.url)],
    colors: [
      { name: "Oq", hex: "#FFFFFF", image: u(porscheWhite.url), stock: 10 },
    ],
    sizes: ["XS", "S", "M", "L", "XL", "XXL", "XXXL"],
    description:
      "911 Porsche GT3 print bilan oq futbolka. Yumshoq paxta, oversize kesim. Har bir qutida 2% keshbek promokodi.",
    specs: [
      { label: "Mato", value: "100% paxta" },
      { label: "Kesim", value: "Oversize" },
      { label: "Print", value: "Porsche 911 GT3" },
      { label: "O'lchamlar", value: "XS — XXXL", highlight: true },
    ],
    rating: 4.85,
    reviews: 42,
    inStock: true,
    cardStyle: "contain-light",
    bundledPromoCount: 1,
  },
  {
    id: "fashion-sneaker",
    title: "Fashion krossofkasi",
    category: "shoes",
    price: 119_990,
    badges: ["premium", "cashback"],
    images: [u(fashionBlack.url), u(fashionWhiteBlue.url), u(fashionWhiteOrange.url)],
    colors: [
      { name: "Qora", hex: "#111111", image: u(fashionBlack.url), stock: 15 },
      { name: "Oq/Ko'k", hex: "#2E7BFF", image: u(fashionWhiteBlue.url), stock: 15 },
      { name: "Oq/Apelsin", hex: "#FF8A2A", image: u(fashionWhiteOrange.url), stock: 15 },
    ],
    sizes: ["39", "40", "41", "42", "43", "44"],
    description:
      "Fashion sport krossofkasi — yengil to'r mato, yumshoq taglik. Kundalik va sport uchun. Har bir qutida 2% keshbek promokodi.",
    specs: [
      { label: "Yuqori qism", value: "Nafas oladigan to'r mato" },
      { label: "Taglik", value: "EVA (yengil)" },
      { label: "Ranglar", value: "3 xil rang" },
      { label: "O'lchamlar", value: "39 — 44", highlight: true },
    ],
    rating: 4.75,
    reviews: 88,
    inStock: true,
    cardStyle: "cover",
    bundledPromoCount: 1,
  },
  {
    id: "striped-shirt",
    title: "Erkaklar uchun chiziqli ko'ylak",
    category: "shirts",
    price: 109_990,
    badges: ["premium", "cashback"],
    images: [u(stripedBlack.url), u(stripedWhite.url), u(stripedGreen.url)],
    colors: [
      { name: "Qora", hex: "#111111", image: u(stripedBlack.url), stock: 15 },
      { name: "Oq", hex: "#FFFFFF", image: u(stripedWhite.url), stock: 15 },
      { name: "Yashil", hex: "#0F5B3E", image: u(stripedGreen.url), stock: 15 },
    ],
    sizes: ["S", "M", "L", "XL", "XXL", "XXXL"],
    description:
      "Klassik chiziqli erkaklar ko'ylagi. Nafas oladigan paxta, ofis va kundalik uchun. Har bir qutida 2% keshbek promokodi.",
    specs: [
      { label: "Mato", value: "100% paxta" },
      { label: "Kesim", value: "Regular fit" },
      { label: "Ranglar", value: "Qora, Oq, Yashil" },
      { label: "O'lchamlar", value: "S — XXXL", highlight: true },
    ],
    rating: 4.8,
    reviews: 63,
    inStock: true,
    cardStyle: "cover",
    bundledPromoCount: 1,
  },
  {
    id: "brooklyn-cap",
    title: "Brooklyn kepkasi",
    category: "caps",
    price: 36_990,
    badges: ["new", "cashback"],
    images: [u(brooklynCream.url), u(brooklynBlack.url), u(brooklynBlue.url), u(brooklynKhaki.url)],
    colors: [
      { name: "Oq rangsiz", hex: "#EDE5D3", image: u(brooklynCream.url), stock: 10 },
      { name: "Qora", hex: "#111111", image: u(brooklynBlack.url), stock: 10 },
      { name: "Ko'k", hex: "#1E2A55", image: u(brooklynBlue.url), stock: 10 },
      { name: "Xaki", hex: "#B49770", image: u(brooklynKhaki.url), stock: 10 },
    ],
    sizes: ["One Size"],
    description:
      "BROOKLYN EST 1631 kashta bilan klassik beysbolka. Regulyator to'qali, 100% paxta. Har bir mahsulotda 2% keshbek promokodi.",
    specs: [
      { label: "Mato", value: "100% paxta" },
      { label: "Ranglar", value: "4 xil rang" },
      { label: "O'lcham", value: "Universal (regulyator)", highlight: true },
      { label: "Kashta", value: "BROOKLYN EST 1631" },
    ],
    rating: 4.9,
    reviews: 51,
    inStock: true,
    cardStyle: "contain-light",
    bundledPromoCount: 1,
  },
  {
    id: "crossbody-waterproof",
    title: "Crossbody suv o'tqazmaydigan erkaklar sumkasi",
    category: "bags",
    price: 108_990,
    badges: ["premium", "cashback"],
    images: [u(crossbodyBlack.url), u(crossbodyBrown.url)],
    colors: [
      { name: "Qora", hex: "#111111", image: u(crossbodyBlack.url), stock: 10 },
      { name: "Jigarrang", hex: "#5C3A21", image: u(crossbodyBrown.url), stock: 10 },
    ],
    sizes: ["One Size"],
    description:
      "LYXD crossbody suv o'tqazmaydigan erkaklar sumkasi. Bardoshli oxford mato, ko'p bo'limli, sozlanadigan lyamka.",
    specs: [
      { label: "Mato", value: "Suv o'tqazmaydigan oxford" },
      { label: "Ranglar", value: "Qora, Jigarrang" },
      { label: "O'lcham", value: "Universal", highlight: true },
      { label: "Bo'limlar", value: "Ko'p bo'limli" },
    ],
    rating: 4.85,
    reviews: 37,
    inStock: true,
    cardStyle: "contain-light",
    bundledPromoCount: 1,
  },
  {
    id: "polo-tshirt",
    title: "POLO erkaklar futbolkasi",
    category: "tshirts",
    price: 109_990,
    badges: ["premium", "cashback"],
    images: [u(poloBlack.url), u(poloWhite.url), u(poloBlue.url), u(poloKhaki.url), u(poloGray.url)],
    colors: [
      { name: "Qora", hex: "#111111", image: u(poloBlack.url), stock: 25 },
      { name: "Oq", hex: "#FFFFFF", image: u(poloWhite.url), stock: 25 },
      { name: "Ko'k", hex: "#9AB4C4", image: u(poloBlue.url), stock: 25 },
      { name: "Xaki", hex: "#C9B79A", image: u(poloKhaki.url), stock: 25 },
      { name: "To'q kulrang", hex: "#5A5A5A", image: u(poloGray.url), stock: 25 },
    ],
    sizes: ["M", "L", "XL", "XXL", "XXXL", "4XL"],
    description:
      "POLO Fashion erkaklar futbolkasi kashta logotip bilan. Yumshoq va sifatli paxta. Har bir qutida keshbek promokodi.",
    specs: [
      { label: "Mato", value: "100% paxta" },
      { label: "Ranglar", value: "5 xil rang" },
      { label: "O'lchamlar", value: "M — 4XL", highlight: true },
      { label: "Logotip", value: "Kashta" },
    ],
    rating: 4.9,
    reviews: 112,
    inStock: true,
    cardStyle: "cover",
    bundledPromoCount: 1,
  },
  {
    id: "spacex-cap",
    title: "SpaceX kepkasi",
    category: "caps",
    price: 63_990,
    badges: ["new", "cashback"],
    images: [u(spacexBlue.url), u(spacexYellow.url)],
    colors: [
      { name: "Och ko'k", hex: "#1E62D0", image: u(spacexBlue.url), stock: 20 },
      { name: "Sariq", hex: "#F5C518", image: u(spacexYellow.url), stock: 20 },
    ],
    sizes: ["One Size"],
    description:
      "SpaceX — Space Exploration Technologies logotipi bilan sport kepkasi. Regulyator to'qali, 100% paxta.",
    specs: [
      { label: "Mato", value: "100% paxta" },
      { label: "Ranglar", value: "Och ko'k, Sariq" },
      { label: "O'lcham", value: "Universal (sozlanadi)", highlight: true },
      { label: "Print", value: "SpaceX logotip" },
    ],
    rating: 4.8,
    reviews: 28,
    inStock: true,
    cardStyle: "contain-light",
    bundledPromoCount: 1,
  },
];

export function getProduct(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}
