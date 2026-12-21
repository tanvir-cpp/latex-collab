import type { components } from "./api";

export type User = components["schemas"]["UserResponseDto"];
export type Project = components["schemas"]["ProjectResponseDto"];
export type ProjectRole = Project["role"];
export type ProjectStatus = Project["status"];
export type ProjectFile = components["schemas"]["FileResponseDto"];
export type CompileBundle = components["schemas"]["CompileBundleDto"];
export type Member = components["schemas"]["MemberResponseDto"];
export type ChatMessage = components["schemas"]["ChatMessageDto"];
export type Version = components["schemas"]["VersionResponseDto"];
export type VersionDetail = components["schemas"]["VersionDetailDto"];
export type ReviewComment = components["schemas"]["CommentResponseDto"];
export type Review = components["schemas"]["ReviewResponseDto"];
export type AiAnswer = components["schemas"]["AiResponseDto"];
