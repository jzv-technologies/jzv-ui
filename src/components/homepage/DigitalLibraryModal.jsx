import React from "react";

const DIGITAL_LIBRARY_ITEMS = [
  {
    id: "english-reading-lobes",
    title: "English Reading Lobes",
    description: "Interactive English reading smartboard and practice lessons.",
    url: "https://jzvonline.in/english/reading/",
    icon: "fa-book-open",
    accentBg: "bg-blue-primary",
    iconBg: "bg-blue-lbg",
    iconColor: "text-blue-primary",
    hoverBorder: "hover:border-blue-primary",
  },
  {
    id: "asan-nahw",
    title: "Asan Nahw",
    description: "Interactive Arabic grammar smartboard and printable lessons.",
    url: "https://jzvonline.in/arabic/asan-nahw/",
    icon: "fa-book-quran",
    accentBg: "bg-emerald-600",
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-600",
    hoverBorder: "hover:border-emerald-600",
  },
];

const DigitalLibraryModal = () => {
  return (
    <div className="space-y-5 py-2">
      <p className="text-dark-muted text-xs font-semibold uppercase tracking-wider">
        Select a resource to open in a new tab
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {DIGITAL_LIBRARY_ITEMS.map((item) => (
          <a
            key={item.id}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`group relative overflow-hidden flex flex-col items-center justify-center text-center p-6 sm:p-8 bg-white border border-light-border ${item.hoverBorder} rounded-2xl shadow-sm hover:shadow-lg hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 min-h-[190px]`}
          >
            <div className={`absolute top-0 left-0 right-0 h-2 ${item.accentBg}`} />
            <div
              className={`w-16 h-16 rounded-2xl ${item.iconBg} ${item.iconColor} flex items-center justify-center text-3xl mb-4 mt-1 group-hover:scale-110 transition-transform duration-200`}
            >
              <i className={`fas ${item.icon}`} aria-hidden="true" />
            </div>
            <h4 className="font-bold text-dark-deepblue text-lg leading-snug mb-1.5 group-hover:text-indigo-600 transition-colors">
              {item.title}
            </h4>
            <p className="text-dark-soft text-xs sm:text-sm leading-relaxed max-w-xs">
              {item.description}
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 group-hover:underline">
              <span>Open</span>
              <i className="fas fa-external-link-alt text-[11px]" aria-hidden="true" />
            </span>
          </a>
        ))}
      </div>
    </div>
  );
};

export default DigitalLibraryModal;
