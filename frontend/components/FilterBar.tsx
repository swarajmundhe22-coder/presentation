import { FilterField, FilterFieldDefinition } from "./FilterField";
import { CorrosionButton } from "./ui";

type FilterBarProps = {
  fields: FilterFieldDefinition[];
  values: Record<string, string>;
  onChange: (key: string, value: string | undefined) => void;
  onReset: () => void;
};

export function FilterBar({ fields, values, onChange, onReset }: FilterBarProps) {
  return (
    <div className="mb-4 rounded-xl border border-lagoon/30 bg-slatewash/30 p-3 shadow-neon md:p-4" data-cinematic-reveal="true">
      <div className="mb-2 flex items-center justify-between">
        <p className="hud-label type-caption">Filter Matrix</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
      {fields.map((field) => (
        <FilterField
          key={field.key}
          field={field}
          value={values[field.key] ?? ""}
          onChange={onChange}
        />
      ))}

      <CorrosionButton
        variant="neutral"
        size="sm"
        glow={false}
        onClick={onReset}
      >
        Reset Filters
      </CorrosionButton>
      </div>
    </div>
  );
}
