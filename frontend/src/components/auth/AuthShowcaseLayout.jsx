import { Bike, Store, Tag } from "lucide-react";
import authFoodBg from "../../assets/auth-food-bg.jpg";

const HIGHLIGHTS = [
  {
    icon: Bike,
    title: "Live Order Tracking",
    subtitle: "Track every step",
  },
  {
    icon: Store,
    title: "Top Restaurants",
    subtitle: "Discover nearby favorites",
  },
  {
    icon: Tag,
    title: "Great Offers",
    subtitle: "Save more on every order",
  },
];

export default function AuthShowcaseLayout({
  headlineTop,
  headlinePrefix,
  headlineAccent,
  subtitle,
  children,
}) {
  return (
    <div className="min-h-[calc(100vh-4rem)] flex bg-white">

      {/* Showcase */}
      <div className="hidden lg:flex w-1/2 relative overflow-hidden text-white">

        <img
          src={authFoodBg}
          alt="Food showcase"
          className="absolute inset-0 w-full h-full object-cover object-bottom"
        />

        <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/50 to-black/20" />

        <div className="relative z-10 max-w-xl mx-auto px-10 py-16">

          <h1 className="text-4xl font-bold leading-tight">
            {headlineTop}
            <br />
            {headlinePrefix}{" "}
            <span className="text-orange-500">
              {headlineAccent}
            </span>
          </h1>

          <p className="mt-4 text-base text-gray-200">
            {subtitle}
          </p>

          <div className="grid grid-cols-3 gap-4 mt-8">
            {HIGHLIGHTS.map(({ icon: Icon, title, subtitle }) => (
              <div
                key={title}
                className="bg-white/10 rounded-xl p-4 text-center"
              >
                <Icon className="w-6 h-6 mx-auto mb-3 text-orange-400" />

                <h3 className="text-sm font-semibold">
                  {title}
                </h3>

                <p className="text-xs text-gray-300 mt-1">
                  {subtitle}
                </p>
              </div>
            ))}
          </div>

        </div>
      </div>

      {/* Auth form */}
      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-md">
          {children}
        </div>
      </div>

    </div>
  );
}