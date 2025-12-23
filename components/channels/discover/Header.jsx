
import Link from "next/link";

export default function Header() {
    return (
        <div className="mb-8 flex flex-col gap-6">
            <Link
                href="/"
                className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-gray-700 transition"
            >
                <i className="fa-solid fa-arrow-left text-xs"></i>
                Back
            </Link>

            <h1 className="text-3xl font-semibold mb-2 text-gray-900">
                Channel Discovery
            </h1>

            <p className="text-gray-500">
                Describe the content you want to make, and Sandcastles will create a watchlist with the best channels to use as inspiration
            </p>
        </div>

    );
}