import Link from "next/link";

const NotFound = () => (
  <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center text-neutral-100">
    <h1 className="text-4xl font-bold">Page not found</h1>
    <p className="text-lg text-neutral-200">
      Check the address, or find a player with the search in the sidebar.
    </p>
    <Link
      className="mt-2 rounded-md bg-sky-400 px-5 py-3 font-semibold text-neutral-950 outline-none hover:bg-sky-300 focus-visible:ring-2 focus-visible:ring-white"
      href="/"
    >
      Go to the front page
    </Link>
  </div>
);

export default NotFound;
