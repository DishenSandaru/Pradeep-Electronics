export default function QuantityStepper({
  name,
  quantity,
  onChange,
}: {
  name: string;
  quantity: number;
  onChange: (quantity: number) => void;
}) {
  const button =
    "h-10 w-10 cursor-pointer text-lg transition hover:text-gold-light disabled:cursor-not-allowed disabled:opacity-30";

  return (
    <div className="flex w-fit items-center border border-[#6b6253]">
      <button
        type="button"
        disabled={quantity <= 1}
        onClick={() => onChange(quantity - 1)}
        aria-label={`Decrease ${name} quantity`}
        className={button}
      >
        −
      </button>
      <span className="min-w-8 text-center text-sm font-semibold tabular-nums">
        {quantity}
      </span>
      <button
        type="button"
        disabled={quantity >= 99}
        onClick={() => onChange(quantity + 1)}
        aria-label={`Increase ${name} quantity`}
        className={button}
      >
        +
      </button>
    </div>
  );
}
