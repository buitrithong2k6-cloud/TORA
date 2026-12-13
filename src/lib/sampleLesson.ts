import type { Folder, Lesson } from '../types/index.ts'
import { createId } from './id.ts'

export function createSampleMedicalSeed(
  existingFolders: readonly Folder[],
  now = Date.now(),
): { newFolder: Folder | null; targetFolderId: string; lesson: Lesson } {
  const existingSubject = existingFolders.find(
    (folder) =>
      folder.parentId === null &&
      folder.name.trim().toLowerCase() === 'nội khoa',
  )

  const newFolder: Folder | null = existingSubject
    ? null
    : {
        id: createId('folder'),
        name: 'Nội khoa',
        parentId: null,
        createdAt: now,
        updatedAt: now,
      }

  const targetFolderId = existingSubject ? existingSubject.id : newFolder!.id

  const lesson: Lesson = {
    id: createId('lesson'),
    schemaVersion: 1,
    title: 'Tim mạch: Đại cương & Điện sinh lý',
    description: 'Bài mẫu Y khoa gồm hệ dẫn truyền tim, huyết động và suy tim cơ bản.',
    folderId: targetFolderId,
    createdAt: now,
    updatedAt: now,
    sections: [
      {
        id: 'sec-dien-sinh-ly',
        title: 'Phần 1: Hệ dẫn truyền & Điện sinh lý tim',
        summary:
          'Nút xoang nhĩ (SA) là chủ nhịp sinh lý (60–100 lần/phút). Xung động đi qua nút nhĩ thất (AV), bó His, hai nhánh và mạng Purkinje để khử cực đồng bộ hai thất.',
      },
      {
        id: 'sec-huyet-dong',
        title: 'Phần 2: Chu chuyển tim & Sinh lý bệnh suy tim',
        summary:
          'Cung lượng tim = Tần số tim × Thể tích nhát bóp. Tiền gánh tuân theo định luật Frank–Starling; hậu gánh phụ thuộc sức cản mạch hệ thống.',
      },
    ],
    questions: [
      {
        id: 'q-sample-1',
        order: 1,
        sectionId: 'sec-dien-sinh-ly',
        prompt:
          'Cấu trúc nào sau đây giữ vai trò chủ nhịp sinh lý bình thường của tim người trưởng thành?',
        options: [
          {
            key: 'A',
            text: 'Nút xoang nhĩ (SA node)',
            explanation:
              'Đúng — tế bào nút xoang có tốc độ khử cực tâm trương tự phát cao nhất (60–100 nhịp/phút).',
          },
          {
            key: 'B',
            text: 'Nút nhĩ thất (AV node)',
            explanation:
              'Sai — nút AV chỉ đóng vai trò chủ nhịp dự phòng (40–60 nhịp/phút) và làm chậm dẫn truyền.',
          },
          {
            key: 'C',
            text: 'Bó His',
            explanation:
              'Sai — bó His là cầu nối dẫn truyền duy nhất bình thường từ nhĩ xuống thất.',
          },
          {
            key: 'D',
            text: 'Mạng lưới Purkinje',
            explanation:
              'Sai — mạng Purkinje có tần số tự phát thấp nhất (20–40 nhịp/phút).',
          },
        ],
        correctKey: 'A',
        explanation:
          'Nút xoang nhĩ (SA) nằm ở chỗ nối tĩnh mạch chủ trên và tâm nhĩ phải, phát xung 60–100 lần/phút nên chi phối toàn bộ tim.',
      },
      {
        id: 'q-sample-2',
        order: 2,
        sectionId: 'sec-dien-sinh-ly',
        prompt:
          'Trên điện tâm đồ (ECG), khoảng PR bình thường phản ánh chủ yếu giai đoạn nào của dẫn truyền?',
        options: [
          {
            key: 'A',
            text: 'Thời gian tái cực của hai tâm thất',
            explanation: 'Sai — tái cực thất biểu hiện qua đoạn ST và sóng T.',
          },
          {
            key: 'B',
            text: 'Dẫn truyền từ nút xoang qua nhĩ và chậm sinh lý tại nút nhĩ thất',
            explanation:
              'Đúng — sự chậm lại ở nút AV tạo thời gian cho tâm nhĩ co tống máu xuống thất trước khi thất khử cực.',
          },
          {
            key: 'C',
            text: 'Khử cực toàn bộ cơ tâm thất',
            explanation: 'Sai — khử cực thất tạo nên phức bộ QRS.',
          },
          {
            key: 'D',
            text: 'Thời kỳ trơ tuyệt đối của mạng Purkinje',
            explanation: 'Sai — tương ứng phần lớn khoảng QT.',
          },
        ],
        correctKey: 'B',
        explanation:
          'Khoảng PR (bình thường 0,12–0,20 giây) đo từ đầu sóng P đến đầu phức bộ QRS, thể hiện thời gian khử cực nhĩ và trì hoãn tại nút AV.',
      },
      {
        id: 'q-sample-3',
        order: 3,
        sectionId: 'sec-dien-sinh-ly',
        prompt:
          'Pha 0 (khử cực nhanh) của điện thế hoạt động tế bào cơ thất bình thường chủ yếu do dòng ion nào đi vào?',
        options: [
          {
            key: 'A',
            text: 'Dòng Na+ đi vào qua kênh natri nhanh',
            explanation:
              'Đúng — mở kênh Na+ phụ thuộc điện thế gây khử cực rất nhanh của cơ thất.',
          },
          {
            key: 'B',
            text: 'Dòng K+ đi ra ngoài màng tế bào',
            explanation: 'Sai — K+ đi ra gây tái cực (pha 1 và pha 3).',
          },
          {
            key: 'C',
            text: 'Dòng Ca2+ đi vào chậm ở pha bình nguyên',
            explanation: 'Sai — dòng Ca2+ typ L duy trì pha 2 (bình nguyên).',
          },
          {
            key: 'D',
            text: 'Hoạt động của bơm Na+/K+-ATPase',
            explanation:
              'Sai — bơm này duy trì gradient ion lúc nghỉ chứ không tạo pha 0.',
          },
        ],
        correctKey: 'A',
        explanation:
          'Tế bào cơ thất (đáp ứng nhanh) có pha 0 do mở ồ ạt kênh Na+ nhanh; khác với tế bào nút SA/AV dùng dòng Ca2+.',
      },
      {
        id: 'q-sample-4',
        order: 4,
        sectionId: 'sec-huyet-dong',
        prompt:
          'Tiếng tim T1 nghe rõ nhất ở mỏm tim được tạo ra chủ yếu bởi sự kiện nào trong chu chuyển tim?',
        options: [
          {
            key: 'A',
            text: 'Đóng van động mạch chủ và van động mạch phổi',
            explanation: 'Sai — đóng các van tổ chim tạo nên tiếng tim T2.',
          },
          {
            key: 'B',
            text: 'Đóng van hai lá và van ba lá khi bắt đầu thì tâm thu',
            explanation:
              'Đúng — áp suất thất tăng đột ngột đẩy đóng van nhĩ thất, khởi đầu pha co đẳng tích.',
          },
          {
            key: 'C',
            text: 'Mở van động mạch chủ ở thì tống máu nhanh',
            explanation: 'Sai — mở van bình thường không tạo tiếng rõ.',
          },
          {
            key: 'D',
            text: 'Máu đổ nhanh vào thất ở đầu thì tâm trương',
            explanation: 'Sai — sự kiện này liên quan tiếng T3 nếu có.',
          },
        ],
        correctKey: 'B',
        explanation:
          'Tiếng T1 ứng với đóng van nhĩ thất (hai lá và ba lá) ngay đầu tâm thu thất.',
      },
      {
        id: 'q-sample-5',
        order: 5,
        sectionId: 'sec-huyet-dong',
        prompt:
          'Theo định luật Frank–Starling, yếu tố nào làm tăng thể tích nhát bóp (Stroke Volume) trong giới hạn sinh lý?',
        options: [
          {
            key: 'A',
            text: 'Tăng hậu gánh đột ngột do co mạch ngoại biên mạnh',
            explanation: 'Sai — tăng hậu gánh quá mức làm giảm thể tích nhát bóp.',
          },
          {
            key: 'B',
            text: 'Tăng thể tích cuối tâm trương (tiền gánh) làm kéo giãn sợi cơ tim tối ưu',
            explanation:
              'Đúng — kéo giãn sợi cơ tim làm tăng lực co bóp tâm thu và thể tích nhát bóp.',
          },
          {
            key: 'C',
            text: 'Giảm lượng máu tĩnh mạch trở về tim phải',
            explanation: 'Sai — giảm hồi lưu tĩnh mạch làm giảm tiền gánh.',
          },
          {
            key: 'D',
            text: 'Ức chế thụ thể beta-1 giao cảm tại cơ tim',
            explanation: 'Sai — làm giảm sức co bóp và tần số tim.',
          },
        ],
        correctKey: 'B',
        explanation:
          'Cơ chế Frank–Starling mô tả mối liên hệ thuận giữa tiền gánh (thể tích cuối tâm trương) và lực co bóp sợi cơ tim.',
      },
      {
        id: 'q-sample-6',
        order: 6,
        sectionId: 'sec-huyet-dong',
        prompt:
          'Trong suy tim mạn có giảm phân suất tống máu (HFrEF), nhóm thuốc nào sau đây được chứng minh giúp giảm tử vong nhờ ức chế hệ RAA?',
        options: [
          {
            key: 'A',
            text: 'Thuốc ức chế men chuyển (ACEi)',
            explanation:
              'Đúng — ACEi giảm hậu gánh, ngăn tái cấu trúc thất trái và cải thiện sống còn.',
          },
          {
            key: 'B',
            text: 'Thuốc lợi tiểu quai đơn thuần liều cao kéo dài',
            explanation:
              'Sai — lợi tiểu quai giảm triệu chứng ứ dịch nhưng không cải thiện tỷ lệ tử vong dài hạn.',
          },
          {
            key: 'C',
            text: 'Thuốc chẹn kênh canxi nhóm non-DHP (Verapamil)',
            explanation:
              'Sai — thường tránh trong HFrEF vì tác dụng ức chế co bóp cơ tim.',
          },
          {
            key: 'D',
            text: 'Thuốc kháng viêm không steroid (NSAIDs)',
            explanation:
              'Sai — NSAIDs gây giữ muối nước và làm nặng thêm suy tim.',
          },
        ],
        correctKey: 'A',
        explanation:
          'Ức chế men chuyển (hoặc ARNI/ARB) là nền tảng điều trị HFrEF vì làm chậm tái cấu trúc thất và giảm tỷ lệ tử vong.',
      },
    ],
  }

  return { newFolder, targetFolderId, lesson }
}
