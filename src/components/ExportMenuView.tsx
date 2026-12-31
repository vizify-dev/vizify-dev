"use client";

import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { buttonClass, type ButtonVariant } from "@/components/Button";
import { ChevronDownIcon, CopyIcon } from "@/components/Icons";

const ITEM =
  "group flex w-full cursor-pointer flex-col items-start gap-[2px] rounded-[8px] px-[10px] py-[8px] text-left text-ink data-focus:bg-sunken";

type ExportMenuViewProps = {
  onDownloadHtml: () => void;
  onDownloadCss: () => void;
  onDownloadJavascript?: () => void;
  onDownloadCsv: () => void;
  onDownloadPdf: () => void;
  onCopyHtml: () => void;
  buttonLabel?: string;
  buttonVariant?: ButtonVariant;
  buttonClassName?: string;
  disabled?: boolean;
};

export default function ExportMenuView({
  onDownloadHtml,
  onDownloadCss,
  onDownloadJavascript,
  onDownloadCsv,
  onDownloadPdf,
  onCopyHtml,
  buttonLabel = "Export",
  buttonVariant = "primary",
  buttonClassName = "",
  disabled = false,
}: ExportMenuViewProps) {
  return (
    <Menu>
      <MenuButton
        id="export-menu-button"
        className={`group ${buttonClass(buttonVariant, buttonClassName)}`}
      >
        {buttonLabel}
        <ChevronDownIcon className="size-[16px] transition-transform group-data-open:rotate-180" />
      </MenuButton>
      <MenuItems
        anchor="bottom end"
        transition
        className="z-50 w-[288px] rounded-[12px] border border-line bg-surface p-[6px] shadow-xl [--anchor-gap:6px] focus:outline-none transition duration-100 ease-out data-closed:scale-95 data-closed:opacity-0"
      >
        <MenuItem>
          <button type="button" disabled={disabled} className={ITEM} onClick={onDownloadHtml}>
            <span className="text-[14px] font-semibold">HTML file</span>
            <span className="text-[12px] text-ink3">Markup with separate asset files · .html</span>
          </button>
        </MenuItem>
        <MenuItem>
          <button type="button" disabled={disabled} className={ITEM} onClick={onDownloadCss}>
            <span className="text-[14px] font-semibold">CSS file</span>
            <span className="text-[12px] text-ink3">Stylesheet referenced by the HTML</span>
          </button>
        </MenuItem>
        {onDownloadJavascript && (
          <MenuItem>
            <button
              type="button"
              disabled={disabled}
              className={ITEM}
              onClick={onDownloadJavascript}
            >
              <span className="text-[14px] font-semibold">JavaScript file</span>
              <span className="text-[12px] text-ink3">
                Interactive behavior referenced by the HTML
              </span>
            </button>
          </MenuItem>
        )}
        <MenuItem>
          <button type="button" disabled={disabled} className={ITEM} onClick={onDownloadCsv}>
            <span className="text-[14px] font-semibold">CSV file</span>
            <span className="text-[12px] text-ink3">Your data as plain text · .csv</span>
          </button>
        </MenuItem>
        <MenuItem>
          <button type="button" disabled={disabled} className={ITEM} onClick={onDownloadPdf}>
            <span className="text-[14px] font-semibold">PDF</span>
            <span className="text-[12px] text-ink3">Opens print dialog · Save as PDF</span>
          </button>
        </MenuItem>
        <div className="mx-[4px] my-[6px] h-px bg-line" />
        <MenuItem>
          <button
            type="button"
            disabled={disabled}
            className={`${ITEM} flex-row items-center gap-[8px]`}
            onClick={onCopyHtml}
          >
            <CopyIcon className="size-[16px] text-ink3" />
            <span className="text-[14px] font-semibold">Copy HTML markup</span>
          </button>
        </MenuItem>
      </MenuItems>
    </Menu>
  );
}
