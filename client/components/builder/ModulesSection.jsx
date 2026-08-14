'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '@/components/ui/accordion';
import { Trash2, Plus } from 'lucide-react';
import InlineEditText from './InlineEditText';
import ConfirmDeleteDialog from './ConfirmDeleteDialog';
import { createModule, updateModule, deleteModule } from '@/lib/api/courseModules';
import { createTopic, updateTopic, deleteTopic } from '@/lib/api/topics';

function TopicRow({ topic, onChanged }) {
  async function handleEdit(val) {
    try {
      await updateTopic(topic._id, { title: val });
      await onChanged();
    } catch {
      toast.error('Failed to update topic');
    }
  }
  async function handleDelete() {
    try {
      await deleteTopic(topic._id);
      await onChanged();
    } catch {
      toast.error('Failed to delete topic');
    }
  }
  return (
    <li className="flex items-center justify-between gap-2 rounded-md border border-slate-100 px-2 py-1.5">
      <InlineEditText value={topic.title} onSave={handleEdit} className="flex-1" textClassName="text-sm" />
      <ConfirmDeleteDialog
        trigger={
          <button className="text-slate-400 hover:text-red-600">
            <Trash2 size={13} />
          </button>
        }
        title="Delete this topic?"
        onConfirm={handleDelete}
      />
    </li>
  );
}

function ModuleBlock({ mod, onChanged }) {
  const [addingTopic, setAddingTopic] = useState(false);
  const [topicDraft, setTopicDraft] = useState('');

  async function handleRename(val) {
    try {
      await updateModule(mod._id, { title: val });
      await onChanged();
    } catch {
      toast.error('Failed to rename module');
    }
  }
  async function handleDeleteModule() {
    try {
      await deleteModule(mod._id);
      await onChanged();
    } catch {
      toast.error('Failed to delete module');
    }
  }
  async function handleAddTopic() {
    if (!topicDraft.trim()) return;
    try {
      await createTopic(mod._id, { title: topicDraft.trim() });
      setTopicDraft('');
      setAddingTopic(false);
      await onChanged();
    } catch {
      toast.error('Failed to add topic');
    }
  }

  return (
    <AccordionItem value={mod._id}>
      <div className="flex items-center justify-between pr-2">
        <AccordionTrigger className="flex-1">
          <InlineEditText value={mod.title} onSave={handleRename} textClassName="text-sm font-medium" />
        </AccordionTrigger>
        <ConfirmDeleteDialog
          trigger={
            <button className="ml-2 text-slate-400 hover:text-red-600">
              <Trash2 size={14} />
            </button>
          }
          title={`Delete module "${mod.title}"?`}
          description="This will also delete all topics inside this module."
          onConfirm={handleDeleteModule}
        />
      </div>
      <AccordionContent>
        <ul className="space-y-1.5">
          {mod.topics.map((topic) => (
            <TopicRow key={topic._id} topic={topic} onChanged={onChanged} />
          ))}
        </ul>
        {addingTopic ? (
          <div className="mt-2 flex gap-2">
            <Input
              autoFocus
              value={topicDraft}
              onChange={(e) => setTopicDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddTopic()}
              placeholder="Topic name"
              className="h-8"
            />
            <Button size="sm" onClick={handleAddTopic}>
              Add
            </Button>
          </div>
        ) : (
          <Button size="sm" variant="ghost" className="mt-2" onClick={() => setAddingTopic(true)}>
            <Plus size={13} className="mr-1" /> Add Topic
          </Button>
        )}
      </AccordionContent>
    </AccordionItem>
  );
}

export default function ModulesSection({ course, onChanged }) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');

  async function handleAddModule() {
    if (!draft.trim()) return;
    try {
      await createModule(course._id, { title: draft.trim() });
      setDraft('');
      setAdding(false);
      await onChanged();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to add module');
    }
  }

  return (
    <div className="space-y-3">
      {course.modules.length === 0 && !adding && (
        <p className="text-sm text-slate-400">No modules yet.</p>
      )}
      <Accordion type="multiple" className="space-y-1">
        {course.modules.map((mod) => (
          <ModuleBlock key={mod._id} mod={mod} onChanged={onChanged} />
        ))}
      </Accordion>

      {adding ? (
        <div className="flex gap-2">
          <Input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddModule()}
            placeholder="Module name"
            className="h-8"
          />
          <Button size="sm" onClick={handleAddModule}>
            Add
          </Button>
        </div>
      ) : (
        <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
          <Plus size={14} className="mr-1" /> Add Module
        </Button>
      )}
    </div>
  );
}