
"use client";
import type React from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DATE_FILTER_OPTIONS, type DateFilterOption } from "@/lib/constants";
import { useLanguage } from '@/contexts/language-provider';
import { getTranslatedDateFilterOption } from '@/lib/localization-utils';

interface DateRangeFilterProps {
  selectedOption: DateFilterOption;
  onOptionChange: (option: DateFilterOption) => void;
}

export function DateRangeFilter({ selectedOption, onOptionChange }: DateRangeFilterProps) {
  const { selectedLanguage, getUIText } = useLanguage();
  return (
    <Select value={selectedOption} onValueChange={onOptionChange}>
      <SelectTrigger className="w-[180px] shadow-sm">
        <SelectValue placeholder={getUIText({ en: "Filter by date", es: "Filtrar por fecha" })} />
      </SelectTrigger>
      <SelectContent>
        {DATE_FILTER_OPTIONS.map(option => (
          <SelectItem key={option} value={option}>
            {getTranslatedDateFilterOption(option, selectedLanguage)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
