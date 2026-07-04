export default function Button({ children, ...props }) {
  return (
    <button
      className="px-4 py-2 text-xs md:text-base rounded-md bg-stone-700 text-stone-200 hover:bg-stone-600 hover:text-stone-100 transition-colors focus:outline-none focus:ring-2 focus:ring-stone-500 focus:ring-offset-2"
      {...props}
    >
      {children}
    </button>
  );
}
