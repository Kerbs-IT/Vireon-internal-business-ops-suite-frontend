import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";

type List = Record<string | number, string>;

interface FilterSelectProps {
  list: List;
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
  className?: string;
}

function FilterSelect({
  list,
  value,
  onChange,
  ariaLabel,
  className = "",
}: FilterSelectProps) {
  return (
    <Select
      value={value}
      onValueChange={(val) => val && onChange(val)}
      items={list}
    >
      <SelectTrigger
        aria-label={ariaLabel}
        className={`w-full min-w-30 bg-white p-4.5 lg:w-auto ${className}`}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {Object.entries(list).map(([key, label]) => (
            <SelectItem key={key} value={key}>
              {label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

export default FilterSelect;
