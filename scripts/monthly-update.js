#!/usr/bin/env node
/**
 * FitScience VN — Monthly Research & Data Sync Script
 *
 * Chạy tự động vào ngày 01 hàng tháng qua GitHub Actions hoặc chạy tay:
 *   GEMINI_API_KEY=your_key node scripts/monthly-update.js
 *   node scripts/monthly-update.js --dry-run
 *
 * Quy trình:
 * 1. Gọi Gemini API (kèm Google Search Grounding) để tìm nghiên cứu mới nhất về
 *    hypertrophy (phì đại cơ) và tối ưu công thức món ăn Việt giàu đạm.
 * 2. Trích xuất JSON có cấu trúc và xác thực nghiêm ngặt qua schema-validator.js.
 * 3. Cập nhật public/data/exercises.json, public/data/nutrition.json và manifest-data.json
 *    kèm nhật ký thay đổi (Changelog) cho tháng mới.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  validateDatasetsOnDisk,
  validateExercise,
  validateMeal,
} from './schema-validator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'public', 'data');

const isDryRun = process.argv.includes('--dry-run');
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

function getCurrentYearMonth() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return { ym: `${y}-${m}`, isoDate: `${y}-${m}-${d}` };
}

function extractJsonBlock(rawText) {
  const fenced = rawText.match(/```json\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : rawText;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1) {
    throw new Error('Không tìm thấy JSON hợp lệ trong phản hồi của Gemini.');
  }
  return JSON.parse(candidate.slice(start, end + 1));
}

async function queryGeminiResearch({ ym, existingExerciseIds, existingMealIds }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;

  const prompt = `
Bạn là chuyên gia Khoa học Thể thao (Hypertrophy / Exercise Biomechanics) và Dinh dưỡng Thể hình tại Việt Nam.
Hãy tìm kiếm các nghiên cứu mới nhất (PubMed / Sports Medicine / JSCR / ISSN) và đề xuất bản cập nhật tháng ${ym} gồm:
1) Tối đa 2 bài tập mới (hoặc cập nhật ghi chú khoa học cho bài hiện có) tập trung vào cơ chế Stretch-Mediated Hypertrophy hoặc tối ưu Stimulus-to-Fatigue Ratio.
2) Tối đa 2 món ăn Việt Nam mới giàu đạm (>=28g Protein/bữa), dễ nấu trong 10-20 phút, nguyên liệu phổ biến ở siêu thị/chợ Việt Nam, tham chiếu USDA FoodData Central hoặc Viện Dinh dưỡng Quốc gia.
3) Danh sách 2-3 gạch đầu dòng ngắn gọn cho Changelog tháng ${ym}.

ID bài tập đã có (không tạo trùng trừ khi muốn cập nhật): ${existingExerciseIds.join(', ')}
ID món ăn đã có (không tạo trùng): ${existingMealIds.join(', ')}

CHỈ trả về JSON đúng cấu trúc sau trong block \`\`\`json ... \`\`\`:
{
  "changelog_summary": "Cập nhật nghiên cứu Khoa học Thể thao & Dinh dưỡng Tháng ${ym}",
  "changelog_items": ["...", "..."],
  "new_exercises": [
    {
      "id": "slug-tieng-anh",
      "name": "Tên tiếng Việt",
      "name_en": "English Name",
      "category": "push | pull | legs | core",
      "primary_muscles": ["..."],
      "secondary_muscles": ["..."],
      "equipment": "...",
      "difficulty": "beginner | intermediate | advanced",
      "default_sets": 3,
      "rep_range": "8-12",
      "rest_seconds": 120,
      "cues": ["...", "..."],
      "common_mistakes": ["...", "..."],
      "scientific_note": "Ghi chú nghiên cứu tối thiểu 30 ký tự...",
      "source_url": "https://pubmed.ncbi.nlm.nih.gov/...",
      "updated_at": "${ym}"
    }
  ],
  "new_meals": [
    {
      "id": "slug-mon-an",
      "name": "Tên món ăn Việt Nam",
      "meal_type": "breakfast | lunch | dinner | snack",
      "prep_time_min": 15,
      "calories": 480,
      "protein_g": 38,
      "carbs_g": 52,
      "fat_g": 12,
      "fiber_g": 6,
      "ingredients": ["...", "..."],
      "steps": ["...", "..."],
      "scientific_note": "Ghi chú dinh dưỡng khoa học tối thiểu 30 ký tự...",
      "source_label": "USDA FoodData Central & Viện Dinh dưỡng Quốc gia",
      "source_url": "https://fdc.nal.usda.gov/",
      "updated_at": "${ym}"
    }
  ]
}
`.trim();

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      tools: [{ google_search: {} }],
      generationConfig: {
        temperature: 0.35,
      },
    }),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Gemini API lỗi HTTP ${res.status}: ${errBody.slice(0, 400)}`);
  }

  const payload = await res.json();
  const text =
    payload?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('\n') || '';

  return extractJsonBlock(text);
}

async function main() {
  const { ym, isoDate } = getCurrentYearMonth();
  console.log(`🔬 FitScience VN Monthly Research Sync — Tháng ${ym} (dryRun=${isDryRun})`);

  // Bước 1: Kiểm tra dữ liệu hiện tại trước khi chạy
  const preCheck = validateDatasetsOnDisk(ROOT_DIR);
  if (!preCheck.valid) {
    console.error('❌ Dữ liệu hiện tại có lỗi schema:', preCheck.errors);
    process.exit(1);
  }
  console.log(
    `📦 Dữ liệu hiện tại: v${preCheck.version} (${preCheck.exerciseCount} bài tập, ${preCheck.mealCount} món ăn).`
  );

  if (!GEMINI_API_KEY) {
    if (isDryRun) {
      console.log(
        'ℹ️ Chưa thiết lập GEMINI_API_KEY — chế độ --dry-run đã hoàn tất kiểm tra Schema thành công.'
      );
      return;
    }
    console.error('❌ Thiếu biến môi trường GEMINI_API_KEY. Hãy thêm vào GitHub Secrets hoặc .env.');
    process.exit(1);
  }

  const exPath = path.join(DATA_DIR, 'exercises.json');
  const nutPath = path.join(DATA_DIR, 'nutrition.json');
  const manifestPath = path.join(DATA_DIR, 'manifest-data.json');

  const exData = JSON.parse(fs.readFileSync(exPath, 'utf8'));
  const nutData = JSON.parse(fs.readFileSync(nutPath, 'utf8'));
  const manifestData = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  // Bước 2: Gọi Gemini + Google Search Grounding
  console.log(`🌐 Đang tổng hợp nghiên cứu mới nhất qua ${GEMINI_MODEL}...`);
  const research = await queryGeminiResearch({
    ym,
    existingExerciseIds: exData.exercises.map((e) => e.id),
    existingMealIds: nutData.meals.map((m) => m.id),
  });

  // Bước 3: Lọc & xác thực JSON Schema nghiêm ngặt
  const acceptedExercises = [];
  for (const [idx, item] of (research.new_exercises || []).entries()) {
    const normalized = { ...item, updated_at: ym };
    const errs = validateExercise(normalized, idx);
    if (errs.length === 0) {
      acceptedExercises.push(normalized);
    } else {
      console.warn('⚠️ Bỏ qua bài tập không đạt chuẩn schema:', errs);
    }
  }

  const acceptedMeals = [];
  for (const [idx, item] of (research.new_meals || []).entries()) {
    const normalized = { ...item, updated_at: ym };
    const errs = validateMeal(normalized, idx);
    if (errs.length === 0) {
      acceptedMeals.push(normalized);
    } else {
      console.warn('⚠️ Bỏ qua món ăn không đạt chuẩn schema:', errs);
    }
  }

  console.log(
    `✅ Đạt chuẩn Schema: +${acceptedExercises.length} bài tập, +${acceptedMeals.length} món ăn.`
  );

  if (isDryRun) {
    console.log('🧪 Chế độ --dry-run: Không ghi đè file JSON.');
    console.log(JSON.stringify({ acceptedExercises, acceptedMeals }, null, 2));
    return;
  }

  // Bước 4: Merge an toàn (upsert theo id)
  const exById = new Map(exData.exercises.map((e) => [e.id, e]));
  for (const ex of acceptedExercises) exById.set(ex.id, ex);

  const mealById = new Map(nutData.meals.map((m) => [m.id, m]));
  for (const meal of acceptedMeals) mealById.set(meal.id, meal);

  const changelogItems =
    Array.isArray(research.changelog_items) && research.changelog_items.length > 0
      ? research.changelog_items
      : [
          `Cập nhật ${acceptedExercises.length} bài tập và ${acceptedMeals.length} món ăn Việt Nam theo nghiên cứu tháng ${ym}.`,
        ];

  exData.version = ym;
  exData.updated_at = ym;
  exData.exercises = Array.from(exById.values());
  exData.changelog = [
    { version: ym, date: isoDate, highlights: changelogItems },
    ...(exData.changelog || []).filter((c) => c.version !== ym),
  ];

  nutData.version = ym;
  nutData.updated_at = ym;
  nutData.meals = Array.from(mealById.values());
  nutData.changelog = [
    { version: ym, date: isoDate, highlights: changelogItems },
    ...(nutData.changelog || []).filter((c) => c.version !== ym),
  ];

  manifestData.version = ym;
  manifestData.updated_at = ym;
  manifestData.changelog = [
    {
      version: ym,
      date: isoDate,
      summary:
        research.changelog_summary ||
        `Cập nhật dữ liệu khoa học Tháng ${ym}`,
      items: changelogItems,
    },
    ...(manifestData.changelog || []).filter((c) => c.version !== ym),
  ];

  fs.writeFileSync(exPath, `${JSON.stringify(exData, null, 2)}\n`, 'utf8');
  fs.writeFileSync(nutPath, `${JSON.stringify(nutData, null, 2)}\n`, 'utf8');
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifestData, null, 2)}\n`, 'utf8');

  // Bước 5: Xác thực cuối cùng sau khi ghi đĩa
  const postCheck = validateDatasetsOnDisk(ROOT_DIR);
  if (!postCheck.valid) {
    console.error('❌ Xác thực sau ghi đĩa thất bại:', postCheck.errors);
    process.exit(1);
  }
  console.log(
    `🚀 Đã cập nhật thành công lên v${postCheck.version} (${postCheck.exerciseCount} bài tập, ${postCheck.mealCount} món ăn).`
  );
}

main().catch((err) => {
  console.error('❌ Monthly sync failed:', err);
  process.exit(1);
});
