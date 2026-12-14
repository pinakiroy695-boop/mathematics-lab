import { ComponentType } from 'react';

export interface LessonSection {
  title: string;
  body: string;
  latex?: string;
}

export interface ModuleLesson {
  /** A short, topic-specific introduction. */
  focus: Record<string, string>;
  sections: LessonSection[];
  /** Topic-specific explanations, when a module covers several distinct topics. */
  topicSections?: Record<string, LessonSection[]>;
  /** One or more interactive laboratories for this module. */
  Lab: ComponentType<{ topicId: string }>;
}
