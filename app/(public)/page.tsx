import Link from "next/link";

export default function HomePage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen py-2 dark:bg-gray-900 dark:text-white">
      <h1 className="text-4xl font-bold">Welcome to the ERP System</h1>
      <p className="mt-3 text-xl">This is the public home page.</p>
      <div className="mt-6">
        <Link href="/login" className="text-blue-500 hover:underline">
          Go to Login
        </Link>
      </div>
    </div>
  );
}