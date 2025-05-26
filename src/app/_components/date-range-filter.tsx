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

interface DateRangeFilterProps {
  selectedOption: DateFilterOption;
  onOptionChange: (option: DateFilterOption) => void;
}

export function DateRangeFilter({ selectedOption, onOptionChange }: DateRangeFilterProps) {
  return (
    <Select value={selectedOption} onValueChange={onOptionChange}>
      <SelectTrigger className="w-[180px] shadow-sm">
        <SelectValue placeholder="Filter by date" />
      </SelectTrigger>
      <SelectContent>
        {DATE_FILTER_OPTIONS.map(option => (
          <SelectItem key={option} value={option}>
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
