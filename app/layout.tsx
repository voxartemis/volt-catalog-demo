import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "ВОЛЬТ — энергия для вашего дела",
  description:
    "Демонстрационный каталог генераторов: подбор оборудования, запрос предложения и журнал заявок. Портфолио Artem Karaninski.",
  icons: { icon: "/favicon.svg" },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
