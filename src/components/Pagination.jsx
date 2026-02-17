import React from 'react';
import ReactPaginate from 'react-paginate';
import { useState, useEffect } from 'react';
const Pagination = ({ entitys, setCurrentItems }) => {
  const [pageCount, setPageCount] = useState(0);

  const [itemOffset, setItemOffset] = useState(0);
  const queryPerPage = 10;

  useEffect(() => {
    const endOffset = itemOffset + queryPerPage;
    if (entitys && entitys.length > 0) {
      setCurrentItems(entitys.slice(itemOffset, endOffset));
      setPageCount(Math.ceil(entitys.length / queryPerPage));
    }
  }, [itemOffset, queryPerPage, entitys]);

  const handlePageClick = (event) => {
    const newOffset = (event.selected * queryPerPage) % entitys.length;
    setItemOffset(newOffset);
  };
  return (
    <div className="w-full flex justify-center">
      <ReactPaginate
        nextLabel="next >"
        onPageChange={handlePageClick}
        pageRangeDisplayed={3}
        marginPagesDisplayed={2}
        pageCount={pageCount}
        previousLabel="< prev"
        pageClassName="page-item"
        pageLinkClassName="page-link"
        previousClassName="page-item"
        previousLinkClassName="page-link"
        nextClassName="page-item"
        nextLinkClassName="page-link"
        breakLabel="..."
        breakClassName="page-item"
        breakLinkClassName="page-link"
        containerClassName="pagination"
        activeClassName="active-pagination"
        renderOnZeroPageCount={null}
      />
    </div>
  );
};

export default Pagination;
