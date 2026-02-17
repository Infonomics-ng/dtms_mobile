import React from 'react';
import { useTheme } from '../inf_common/themes/useTheme';

const CustomPagination = ({
  pageCount = 0,
  currentPage = 0,
  handlePageClick,
  itemsPerPage,
  handleItemsPerPageChange,
  entitys,
}) => {
  const thisEntity = entitys ?? [];

  const { isDark, text, border, button, ui, transition } = useTheme();

  const baseItem =
    `inline-flex items-center justify-center px-2 py-1 rounded-sm !text-xs !font-normal leading-5 ${transition}`;
  const activeItem = `${button.primary}`; // standardized primary color from theme
  const inactiveItem = isDark
    ? 'bg-gray-800 text-gray-200 hover:bg-gray-700'
    : 'bg-gray-200 text-gray-700 hover:bg-gray-300';
  const disabledItem = 'opacity-50 cursor-not-allowed';

  const renderPageNumbers = () => {
    if (pageCount <= 0) return null;

    const pageNumbers = [];
    const totalPagesToShow = 5;

    let startPage = Math.max(0, currentPage - Math.floor(totalPagesToShow / 2));
    let endPage = Math.min(pageCount - 1, startPage + totalPagesToShow - 1);

    if (endPage - startPage + 1 < totalPagesToShow) {
      startPage = Math.max(0, endPage - totalPagesToShow + 1);
    }

    if (startPage > 0) {
      pageNumbers.push(
        <span key="left-ellipsis" className={`px-1 !text-xs ${text.muted}`}>…</span>
      );
    }

    for (let i = startPage; i <= endPage; i++) {
      const isActive = currentPage === i;
      pageNumbers.push(
        <button
          key={i}
          type="button"
          // IMPORTANT: no aria-current so no global CSS bumps
          className={`${baseItem} ${isActive ? activeItem : inactiveItem}`}
          onClick={() => handlePageClick(i)}
        >
          {i + 1}
        </button>
      );
    }

    if (endPage < pageCount - 1) {
      pageNumbers.push(
        <span key="right-ellipsis" className={`px-1 !text-xs ${text.muted}`}>…</span>
      );
    }

    return pageNumbers;
  };

  const handleSelectChange = (e) => {
    const newItemsPerPage = parseInt(e.target.value, 10);
    handleItemsPerPageChange(newItemsPerPage);
  };

  const isPrevDisabled = currentPage === 0 || thisEntity.length === 0;
  const isNextDisabled = currentPage === pageCount - 1 || thisEntity.length === 0;

  return (
    <div
      className={[
        "p-2 flex flex-col lg:flex-row justify-between items-center text-xs",
        isDark ? "bg-gray-900" : "bg-gray-50",
        "border-t",
        border.primary,
        transition,
      ].join(" ")}
    >
      {/* Left: page size + summary */}
      <div className="flex flex-col lg:flex-row items-center space-y-1 lg:space-y-0 lg:space-x-2 mb-2 lg:mb-0 text-xs">
        <label className={`${text.muted} whitespace-nowrap`}>Items per page:</label>
        <div className="relative">
          <select
            className={[
              ui.inputSmallEditable,
              "!px-2 pt-0.5 pb-0.5 pr-8 rounded-sm text-xs appearance-none min-w-[80px]",
            ].join(" ")}
            onChange={handleSelectChange}
            value={itemsPerPage}
          >
            <option value={10}>10</option>
            <option value={15}>15</option>
            <option value={20}>20</option>
            <option value={30}>30</option>
            <option value={40}>40</option>
            <option value={50}>50</option>
          </select>
        </div>
        <p className={`${text.muted} whitespace-nowrap text-xs`}>
          Showing {Math.min(currentPage * itemsPerPage + 1, thisEntity.length)} to{' '}
          {Math.min((currentPage + 1) * itemsPerPage, thisEntity.length)} of{' '}
          {thisEntity.length} entries
        </p>
      </div>

      {/* Right: pagination */}
      <nav aria-label="Pagination" className={`flex justify-center items-center gap-1 text-xs ${text.muted}`}>
        <button
          type="button"
          className={`${baseItem} ${inactiveItem} ${isPrevDisabled ? disabledItem : ''}`}
          onClick={() => !isPrevDisabled && handlePageClick(currentPage - 1)}
          disabled={isPrevDisabled}
          aria-label="Previous page"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        {renderPageNumbers()}

        <button
          type="button"
          className={`${baseItem} ${inactiveItem} ${isNextDisabled ? disabledItem : ''}`}
          onClick={() => !isNextDisabled && handlePageClick(currentPage + 1)}
          disabled={isNextDisabled}
          aria-label="Next page"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </nav>
    </div>
  );
};

export default CustomPagination;
