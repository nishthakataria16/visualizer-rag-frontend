'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  TrashIcon,
  DocumentTextIcon,
  MagnifyingGlassIcon,
  Squares2X2Icon,
  ListBulletIcon
} from '@heroicons/react/24/outline';
import {
  FileIcon,
  FileTextIcon,
  FileType,
  MoreVertical
} from 'lucide-react';
import toast from 'react-hot-toast';
import { documentAPI, DocumentInfo } from '@/lib/api';
import { formatBytes, formatDate } from '@/lib/utils';
import { useEffect, useRef, useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type ViewMode = 'list' | 'grid';
type SortBy = 'name' | 'date' | 'size';

export function DocumentList() {
  const queryClient = useQueryClient();
  const previousProcessingCount = useRef<number>(0);
  const graphRefreshTimer = useRef<NodeJS.Timeout | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortBy>('date');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedDocs, setSelectedDocs] = useState<Set<string>>(new Set());
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [documentToDelete, setDocumentToDelete] = useState<{
    id: string;
    filename: string;
  } | null>(null);

  const { data: documents, isLoading, error } = useQuery({
    queryKey: ['documents'],
    queryFn: async () => {
      const response = await documentAPI.list();
      return response.data;
    },
    staleTime: 0,
    refetchOnMount: true,
    refetchInterval: query => {
      const hasProcessing = query?.state?.data?.some(
        (doc: DocumentInfo) => doc.status === 'processing'
      );
      return hasProcessing ? 2000 : false;
    }
  });

  useEffect(() => {
    if (!documents) return;

    const currentProcessingCount = documents.filter(
      doc => doc.status === 'processing'
    ).length;

    if (
      previousProcessingCount.current > 0 &&
      currentProcessingCount === 0
    ) {
      if (graphRefreshTimer.current) {
        clearTimeout(graphRefreshTimer.current);
      }

      graphRefreshTimer.current = setTimeout(() => {
        console.log('Refreshing graph after document processing completed');
        queryClient.invalidateQueries({ queryKey: ['graph'] });
        graphRefreshTimer.current = null;
      }, 1000);
    }

    previousProcessingCount.current = currentProcessingCount;

    return () => {
      if (graphRefreshTimer.current) {
        clearTimeout(graphRefreshTimer.current);
      }
    };
  }, [documents, queryClient]);

  const deleteMutation = useMutation({
    mutationFn: documentAPI.delete,
    onSuccess: () => {
      toast.success('Document deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['graph'] });
      setSelectedDocs(new Set());
    },
    onError: (error: unknown) => {
      const errorMessage =
        error && typeof error === 'object' && 'response' in error
          ? (error.response as { data?: { detail?: string } })?.data
              ?.detail || 'Failed to delete document'
          : 'Failed to delete document';
      toast.error(errorMessage);
    }
  });

  const handleDeleteClick = (id: string, filename: string) => {
    setDocumentToDelete({ id, filename });
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (documentToDelete) {
      deleteMutation.mutate(documentToDelete.id);
      setDeleteDialogOpen(false);
      setDocumentToDelete(null);
    }
  };

  const handleBulkDelete = () => {
    if (selectedDocs.size === 0) return;

    if (
      window.confirm(
        `Delete ${selectedDocs.size} selected document(s)?`
      )
    ) {
      const deletePromises = Array.from(selectedDocs).map(id =>
        documentAPI.delete(id)
      );

      Promise.all(deletePromises)
        .then(() => {
          toast.success(
            `${selectedDocs.size} document(s) deleted successfully`
          );
          queryClient.invalidateQueries({ queryKey: ['documents'] });
          queryClient.invalidateQueries({ queryKey: ['graph'] });
          setSelectedDocs(new Set());
        })
        .catch(() => {
          toast.error('Failed to delete some documents');
        });
    }
  };

  const toggleSelection = (id: string) => {
    setSelectedDocs(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const toggleSelectAll = () => {
    if (!filteredDocuments) return;

    if (selectedDocs.size === filteredDocuments.length) {
      setSelectedDocs(new Set());
    } else {
      setSelectedDocs(new Set(filteredDocuments.map(doc => doc.id)));
    }
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'pdf':
        return <FileType className="h-4 w-4 text-red-500" />;
      case 'txt':
        return <FileTextIcon className="h-4 w-4 text-gray-500" />;
      case 'docx':
        return <FileIcon className="h-4 w-4 text-blue-500" />;
      default:
        return <DocumentTextIcon className="h-4 w-4 text-gray-400" />;
    }
  };

  // Filter and sort documents
  const filteredDocuments = documents
    ?.filter(doc => {
      const matchesSearch = doc.filename
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
      const matchesStatus =
        statusFilter === 'all' || doc.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.filename.localeCompare(b.filename);
        case 'date':
          return (
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime()
          );
        case 'size':
          return b.size - a.size;
        default:
          return 0;
      }
    });

  if (isLoading) {
    return (
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-gray-900">Documents</h3>
        <div className="animate-pulse space-y-1.5">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="bg-gray-100 rounded-lg p-2 h-12"
            ></div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-gray-900">Documents</h3>
        <div className="text-xs text-red-600 p-2 bg-red-50 rounded-lg">
          Failed to load documents. Please try again.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-gray-900">Documents</h3>
        {documents && documents.length > 0 && (
          <Badge variant="secondary">
            {filteredDocuments?.length || 0} of {documents.length}
          </Badge>
        )}
      </div>

      {documents && documents.length > 0 && (
        <>
          {/* Search & Filters */}
          <div className="space-y-1.5">
            {/* Search Bar */}
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400 z-10" />
              <Input
                type="text"
                placeholder="Search documents..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-7 h-8 text-xs"
              />
            </div>

            {/* Filters & Actions */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-1.5">
                {/* Status Filter */}
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger size="sm" className="h-7 text-[10px] min-w-[100px]">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="all" className="text-[10px] focus:bg-blue-600 focus:text-white">All Status</SelectItem>
                    <SelectItem value="completed" className="text-[10px] focus:bg-blue-600 focus:text-white">Completed</SelectItem>
                    <SelectItem value="processing" className="text-[10px] focus:bg-blue-600 focus:text-white">Processing</SelectItem>
                    <SelectItem value="failed" className="text-[10px] focus:bg-blue-600 focus:text-white">Failed</SelectItem>
                  </SelectContent>
                </Select>

                {/* Sort By */}
                <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortBy)}>
                  <SelectTrigger size="sm" className="h-7 text-[10px] min-w-[120px]">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="date" className="text-[10px] focus:bg-blue-600 focus:text-white">Sort by Date</SelectItem>
                    <SelectItem value="name" className="text-[10px] focus:bg-blue-600 focus:text-white">Sort by Name</SelectItem>
                    <SelectItem value="size" className="text-[10px] focus:bg-blue-600 focus:text-white">Sort by Size</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* View Mode Toggle */}
              <div className="flex items-center space-x-0.5 border border-input rounded-lg p-0.5 bg-background">
                <Button
                  onClick={() => setViewMode('list')}
                  variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                  size="icon"
                  className={`h-6 w-6 ${
                    viewMode === 'list'
                      ? 'bg-primary/10 text-primary hover:bg-primary/20'
                      : 'text-muted-foreground'
                  }`}
                  title="List view"
                >
                  <ListBulletIcon className="h-3.5 w-3.5" />
                </Button>
                <Button
                  onClick={() => setViewMode('grid')}
                  variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                  size="icon"
                  className={`h-6 w-6 ${
                    viewMode === 'grid'
                      ? 'bg-primary/10 text-primary hover:bg-primary/20'
                      : 'text-muted-foreground'
                  }`}
                  title="Grid view"
                >
                  <Squares2X2Icon className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            {/* Bulk Actions */}
            {selectedDocs.size > 0 && (
              <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-lg p-1.5">
                <Badge variant="default" className="bg-blue-600">
                  {selectedDocs.size} selected
                </Badge>
                <Button
                  onClick={handleBulkDelete}
                  variant="destructive"
                  size="sm"
                  className="h-6 text-[10px]"
                >
                  Delete Selected
                </Button>
              </div>
            )}
          </div>
        </>
      )}

      {/* Documents List/Grid */}
      {!filteredDocuments || filteredDocuments.length === 0 ? (
        <div className="text-center py-8">
          <DocumentTextIcon className="h-8 w-8 text-gray-300 mx-auto mb-2" />
          <div className="text-xs text-gray-500">
            {searchQuery || statusFilter !== 'all' ? (
              <>
                No documents match your filters.
                <br />
                <Button
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('all');
                  }}
                  variant="link"
                  size="sm"
                  className="text-[10px] mt-1 h-auto p-0"
                >
                  Clear filters
                </Button>
              </>
            ) : (
              <>
                No documents uploaded yet.
                <br />
                Upload a document to get started.
              </>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Select All Checkbox */}
          {filteredDocuments.length > 1 && (
            <div className="flex items-center space-x-1.5 px-0.5">
              <Checkbox
                checked={
                  selectedDocs.size === filteredDocuments.length &&
                  filteredDocuments.length > 0
                }
                onCheckedChange={toggleSelectAll}
                id="select-all"
              />
              <label
                htmlFor="select-all"
                className="text-[10px] text-gray-600 cursor-pointer"
              >
                Select all
              </label>
            </div>
          )}

          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 gap-2'
                : 'space-y-1.5'
            }
          >
            {filteredDocuments.map((doc: DocumentInfo) => (
              <div
                key={doc.id}
                className={`bg-white border rounded-lg p-2 transition-all ${
                  selectedDocs.has(doc.id)
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:shadow-md'
                }`}
              >
                <div className="flex items-start space-x-2">
                  {/* Checkbox */}
                  <Checkbox
                    checked={selectedDocs.has(doc.id)}
                    onCheckedChange={() => toggleSelection(doc.id)}
                    className="mt-0.5"
                  />

                  {/* File Icon */}
                  <div className="flex-shrink-0 mt-0.5">
                    {getFileIcon(doc.filename)}
                  </div>

                  {/* Document Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <h4 className="text-xs font-medium text-gray-900 truncate pr-2">
                        {doc.filename}
                      </h4>

                      {/* Actions Dropdown */}
                      <DropdownMenu>
                        <DropdownMenuTrigger className="text-gray-400 hover:text-gray-600">
                          <MoreVertical className="h-3.5 w-3.5" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() =>
                              handleDeleteClick(doc.id, doc.filename)
                            }
                            className="text-red-600"
                          >
                            <TrashIcon className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    {/* Metadata */}
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] text-gray-500">
                      <span>{formatBytes(doc.size)}</span>
                      <span>•</span>
                      <span>{doc.chunk_count} chunks</span>
                      <span>•</span>
                      <span>{doc.entity_count} entities</span>
                    </div>

                    {/* Date & Status */}
                    <div className="mt-1.5 flex items-center justify-between">
                      <span className="text-[10px] text-gray-500">
                        {formatDate(doc.created_at)}
                      </span>
                      <div className="flex flex-col items-end gap-0.5">
                        <Badge
                          variant={
                            doc.status === 'completed' ? 'completed' :
                            doc.status === 'processing' ? 'processing' :
                            doc.status === 'failed' ? 'failed' :
                            'secondary'
                          }
                        >
                          {doc.status === 'processing'
                            ? `${Math.round((doc.progress || 0) * 100)}%`
                            : doc.status}
                        </Badge>
                        {doc.status === 'processing' && doc.message && (
                          <span className="text-[10px] text-gray-400 italic max-w-[100px] truncate">
                            {doc.message}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Document</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{' '}
              <span className="font-semibold text-gray-900">
                {documentToDelete?.filename}
              </span>
              ? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
