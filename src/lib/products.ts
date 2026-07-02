import createdWhite from "@/assets/created-tshirt-white.png.asset.json";
import createdBlack from "@/assets/created-tshirt-black.png.asset.json";
import linenWhite from "@/assets/linen-shirt-white.jpg.asset.json";
import linenBlack from "@/assets/linen-shirt-black.jpg.asset.json";
import linenGray from "@/assets/linen-shirt-gray.jpg.asset.json";
import linenGreen from "@/assets/linen-shirt-green.jpg.asset.json";

export type ProductBadge = "new" | "sale" | "hot" | "original" | "premium";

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
}

export const CATEGORIES = [
  { id: "all", label: "Hammasi" },
  { id: "tshirts", label: "Futbolkalar" },
  { id: "shirts", label: "Ko'ylaklar" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export const CASHBACK_RATE = 0.02;

export const DEFAULT_SIZES = ["M", "L", "XL", "XXL", "XXXL", "XXXXL", "5XL"] as const;

export const PRODUCTS: Product[] = [
  {
    id: "created-tshirt",
    title: "Created erkaklar futbolkasi",
    category: "tshirts",
    price: 89_990,
    badges: ["premium", "new"],
    images: [createdWhite.url, createdBlack.url],
    colors: [
      { name: "Oq", hex: "#FFFFFF", image: createdWhite.url, stock: 5 },
      { name: "Qora", hex: "#111111", image: createdBlack.url, stock: 5 },
    ],
    sizes: [...DEFAULT_SIZES],
    description:
      "Created — 100% paxtadan tikilgan, oversize kesim, yumshoq va nafas oladigan mato. Kundalik va sport uslubi uchun ideal.",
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
  },
  {
    id: "linen-shirt",
    title: "Zig'ir erkaklar ko'ylagi",
    category: "shirts",
    price: 129_990,
    badges: ["original", "hot"],
    images: [linenWhite.url, linenBlack.url, linenGray.url, linenGreen.url],
    colors: [
      { name: "Oq", hex: "#F5F5F5", image: linenWhite.url, stock: 5 },
      { name: "Qora", hex: "#111111", image: linenBlack.url, stock: 5 },
      { name: "Kulrang", hex: "#B5B5B5", image: linenGray.url, stock: 5 },
      { name: "Yashil", hex: "#6B8F71", image: linenGreen.url, stock: 5 },
    ],
    sizes: [...DEFAULT_SIZES],
    description:
      "Zig'ir tolasidan tikilgan yengil va nafas oladigan erkaklar ko'ylagi. Yozgi va bahorgi mavsum uchun mukammal, klassik va zamonaviy uslublarga mos.",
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
  },
];

export function getProduct(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}
