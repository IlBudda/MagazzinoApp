'use client';

// FilterBar must be a 'use client' component because it uses onChange handlers.
// Server Components cannot have event handlers — this was extracted per Next.js App Router rules.

import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { useCallback } from 'react';

interface FilterBarOption {
  value: string;
  label: string;
}

interface FilterBarProps {
  searchPlaceholder?: string;
  selectOptions?: FilterBarOption[];
  selectName?: string;
  defaultSearch?: string;
  defaultSelect?: string;
}

export function FilterBar({
  searchPlaceholder = 'Cerca...',
  selectOptions,
  selectName = 'stato',
  defaultSearch = '',
  defaultSelect = 'tutti',
}: FilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const createQueryString = useCallback(
    (updates: Record<string, string>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [name, value] of Object.entries(updates)) {
        if (value) {
          params.set(name, value);
        } else {
          params.delete(name);
        }
      }
      return params.toString();
    },
    [searchParams]
  );

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const q = (form.elements.namedItem('q') as HTMLInputElement)?.value || '';
    router.push(`${pathname}?${createQueryString({ q })}`);
  };

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    router.push(`${pathname}?${createQueryString({ [selectName]: value })}`);
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              name="q"
              defaultValue={defaultSearch}
              placeholder={searchPlaceholder}
              className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg
                         focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
          <button
            type="submit"
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium sm:hidden"
          >
            Cerca
          </button>
        </form>

        {/* State filter select — auto-submits on change */}
        {selectOptions && selectOptions.length > 0 && (
          <div className="sm:w-48">
            <select
              name={selectName}
              defaultValue={defaultSelect}
              onChange={handleSelectChange}
              className="w-full h-10 px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm
                         focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              {selectOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
}
