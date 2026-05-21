"use client";

import { Search, Calendar, ChevronDown, FileText } from "lucide-react";
import { useRouter } from "next/navigation";

export function FilterBar(): React.JSX.Element {
  const router = useRouter();

  return (
    <div className="flex items-stretch border border-gray-200 bg-white overflow-x-auto">
      {/* Search */}
      <div className="relative flex items-center border-r border-gray-200 min-w-[200px] flex-1">
        <Search className="absolute left-3 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search here"
          className="w-full pl-9 pr-4 py-2.5 text-sm outline-none placeholder:text-gray-400"
        />
      </div>

      {/* Dropdown Type */}
      <div className="relative flex items-center border-r border-gray-200 min-w-[140px] bg-slate-50/50">
        <select className="w-full pl-4 pr-8 py-2.5 text-sm outline-none appearance-none bg-transparent cursor-pointer text-gray-700">
          <option value="no_spk">No. SPK</option>
          <option value="no_surat_jalan">No. Surat Jalan</option>
        </select>
        <ChevronDown className="absolute right-3 w-4 h-4 text-gray-400 pointer-events-none" />
      </div>

      {/* Text Input */}
      <div className="flex items-center border-r border-gray-200 min-w-[180px]">
        <input
          type="text"
          placeholder="Type No. SPK"
          className="w-full px-4 py-2.5 text-sm outline-none placeholder:text-gray-400"
        />
      </div>

      {/* Date Picker */}
      <div className="relative flex items-center min-w-[220px]">
        <Calendar className="absolute left-4 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="DD/MM/YY - DD/MM/YY"
          className="w-full pl-10 pr-4 py-2.5 text-sm outline-none placeholder:text-gray-400"
        />
      </div>

      {/* Push Create SPK to the right if there's space */}
      <div className="flex-1 bg-white border-l border-gray-200 flex justify-end">
        <button
          onClick={() => router.push("/work-orders/create")}
          className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors border-l border-gray-200"
        >
          <FileText className="w-4 h-4" />
          Create SPK
        </button>
      </div>
    </div>
  );
}
