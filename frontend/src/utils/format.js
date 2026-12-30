const numberFormat = new Intl.NumberFormat("en-US");

/** 4500 -> "4,500 Birr" */
export const formatPrice = (value) =>
  `${numberFormat.format(Number(value) || 0)} Birr`;

/** 4.333 -> "4.3" */
export const formatRating = (value) => (Number(value) || 0).toFixed(1);

/** "2026-01-30T18:32:29.124Z" -> "Jan 30, 2026" */
export const formatDate = (iso) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
};

/** 4 -> "★★★★☆" */
export const stars = (rating) => {
  const n = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
  return "★".repeat(n) + "☆".repeat(5 - n);
};
