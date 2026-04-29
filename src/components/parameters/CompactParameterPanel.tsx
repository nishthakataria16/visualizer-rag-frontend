'use client';

import { RAGParameters } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface CompactParameterPanelProps {
  parameters: RAGParameters;
  onParametersChange: (parameters: RAGParameters) => void;
}

export function CompactParameterPanel({ parameters, onParametersChange }: CompactParameterPanelProps) {
  const updateParameter = <K extends keyof RAGParameters>(
    key: K,
    value: RAGParameters[K]
  ) => {
    onParametersChange({ ...parameters, [key]: value });
  };

  return (
    <div className="space-y-4">
      {/* Retrieval Parameters */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">Retrieval</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Top K Results
            </label>
            <input
              type="range"
              min="1"
              max="20"
              value={parameters.top_k}
              onChange={(e) => updateParameter('top_k', parseInt(e.target.value))}
              className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>1</span>
              <span className="font-medium">{parameters.top_k}</span>
              <span>20</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Similarity Threshold
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={parameters.similarity_threshold}
              onChange={(e) => updateParameter('similarity_threshold', parseFloat(e.target.value))}
              className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>0.0</span>
              <span className="font-medium">{parameters.similarity_threshold.toFixed(2)}</span>
              <span>1.0</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Max Graph Hops
            </label>
            <input
              type="range"
              min="1"
              max="5"
              value={parameters.max_hops}
              onChange={(e) => updateParameter('max_hops', parseInt(e.target.value))}
              className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>1</span>
              <span className="font-medium">{parameters.max_hops}</span>
              <span>5</span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={parameters.include_entities}
                onChange={(e) => updateParameter('include_entities', e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="ml-2 text-xs text-gray-700">Include Entities</span>
            </label>

            <label className="flex items-center">
              <input
                type="checkbox"
                checked={parameters.include_relationships}
                onChange={(e) => updateParameter('include_relationships', e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="ml-2 text-xs text-gray-700">Include Relationships</span>
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Generation Parameters */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">Generation</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Temperature
            </label>
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              value={parameters.temperature}
              onChange={(e) => updateParameter('temperature', parseFloat(e.target.value))}
              className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>0.0</span>
              <span className="font-medium">{parameters.temperature.toFixed(1)}</span>
              <span>2.0</span>
            </div>
            <p className="text-xs text-gray-500 mt-1">Higher values = more creative</p>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Max Tokens
            </label>
            <input
              type="range"
              min="50"
              max="2000"
              step="50"
              value={parameters.max_tokens}
              onChange={(e) => updateParameter('max_tokens', parseInt(e.target.value))}
              className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>50</span>
              <span className="font-medium">{parameters.max_tokens}</span>
              <span>2000</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Model
            </label>
            <select
              value={parameters.model_name}
              onChange={(e) => updateParameter('model_name', e.target.value)}
              className="w-full px-2 py-1 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="qwen2.5:7b-instruct">Qwen2.5 7B Instruct</option>
              <option value="codellama">Code Llama</option>
              <option value="mistral">Mistral</option>
              <option value="orca-mini">Orca Mini</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Quick Presets */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">Quick Presets</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onParametersChange({
                top_k: 3,
                similarity_threshold: 0.8,
                max_hops: 1,
                include_entities: true,
                include_relationships: false,
                temperature: 0.3,
                max_tokens: 256,
                model_name: 'qwen2.5:7b-instruct',
              })}
              className="text-xs"
            >
              Precise
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onParametersChange({
                top_k: 7,
                similarity_threshold: 0.6,
                max_hops: 3,
                include_entities: true,
                include_relationships: true,
                temperature: 0.7,
                max_tokens: 512,
                model_name: 'qwen2.5:7b-instruct',
              })}
              className="text-xs"
            >
              Balanced
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onParametersChange({
                top_k: 10,
                similarity_threshold: 0.5,
                max_hops: 4,
                include_entities: true,
                include_relationships: true,
                temperature: 1.0,
                max_tokens: 1024,
                model_name: 'qwen2.5:7b-instruct',
              })}
              className="text-xs"
            >
              Creative
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onParametersChange({
                top_k: 5,
                similarity_threshold: 0.7,
                max_hops: 2,
                include_entities: true,
                include_relationships: true,
                temperature: 0.7,
                max_tokens: 512,
                model_name: 'qwen2.5:7b-instruct',
              })}
              className="text-xs"
            >
              Default
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}