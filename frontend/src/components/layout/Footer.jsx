export default function Footer() {
  return (
    <footer className="bg-[#151821] text-gray-400">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 py-5 flex flex-col sm:flex-row items-center justify-between gap-2">
        <span className="text-lg font-extrabold tracking-tight text-white">
          Food<span className="text-[#dc5318]">Flow</span>
        </span>
        <p className="text-base text-gray-400">
          &copy; {new Date().getFullYear()} FoodFlow. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
