import { Plus_Jakarta_Sans, Geist_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata = {
  title: "SealChain — Where Trust Grows | Decentralized Credential Validator",
  description:
    "A cryptographic, utility-driven verification network designed for native trust accrual and seamless integration into higher education and Web3.",
  keywords: [
    "SealChain",
    "Blockchain Certificate",
    "Merkle Batch",
    "ERC-5192",
    "Soulbound Token",
    "Polygon Amoy",
    "Web3 Credential",
  ],
  authors: [{ name: "Talha" }],
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${geistMono.variable} scroll-smooth`}>
      <body className="min-h-screen bg-[#FAF9FD] text-[#111222] font-sans antialiased selection:bg-[#E2D9FC] selection:text-[#3B1F8C]">
        {children}
      </body>
    </html>
  );
}
