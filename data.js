/* Static prototype content. All localized values are {vi, en}; sample/demo
   entries are labelled as such in the UI. No server data is implied. */
window.DN = window.DN || {};

(function () {
  const L = (vi, en) => ({ vi, en });

  const areas = [
    {
      id: "games",
      icon: "games",
      labelKey: "areas.games",
      descKey: "areas.games.desc",
      snapKey: "home.snap.games",
      href: "#/games",
      subs: [
        { href: "#/games", labelKey: "sub.games.overview" },
        { href: "#/games/signal-pairs", labelKey: "sub.games.play" },
        { href: "#/games/upload", labelKey: "sub.games.upload" }
      ]
    },
    {
      id: "ai",
      icon: "ai",
      labelKey: "areas.ai",
      descKey: "areas.ai.desc",
      snapKey: "home.snap.ai",
      href: "#/ai",
      subs: [
        { href: "#/ai", labelKey: "sub.ai.chat" },
        { href: "#/ai/tools", labelKey: "sub.ai.tools" }
      ]
    },
    {
      id: "community",
      icon: "community",
      labelKey: "areas.community",
      descKey: "areas.community.desc",
      snapKey: "home.snap.community",
      href: "#/community",
      subs: [
        { href: "#/community", labelKey: "sub.community.feed" },
        { href: "#/memes", labelKey: "sub.community.memes" },
        { href: "#/audio", labelKey: "sub.community.audio" },
        { href: "#/video", labelKey: "sub.community.video" },
        { href: "#/community/saved", labelKey: "sub.community.saved" },
        { href: "#/community/new", labelKey: "sub.community.new" }
      ]
    },
    {
      id: "projects",
      icon: "projects",
      labelKey: "areas.projects",
      descKey: "areas.projects.desc",
      snapKey: "home.snap.projects",
      href: "#/projects",
      subs: [
        { href: "#/projects", labelKey: "sub.projects.all" },
        { href: "#/projects/corevault", labelKey: "sub.projects.corevault" },
        { href: "#/projects/damnay-web", labelKey: "sub.projects.damnay" }
      ]
    },
    {
      id: "updates",
      icon: "updates",
      labelKey: "areas.updates",
      descKey: "areas.updates.desc",
      snapKey: "home.snap.updates",
      href: "#/updates",
      subs: [
        { href: "#/updates", labelKey: "sub.updates.timeline" },
        { href: "#/updates?cat=product", labelKey: "sub.updates.product" },
        { href: "#/updates?cat=engineering", labelKey: "sub.updates.engineering" },
        { href: "#/updates?cat=design", labelKey: "sub.updates.design" }
      ]
    }
  ];

  const gameCategories = {
    memory: L("Trí nhớ", "Memory"),
    community: L("Cộng đồng", "Community"),
    experimental: L("Thử nghiệm", "Experimental")
  };

  const games = [
    {
      id: "signal-pairs",
      title: "Signal Pairs",
      featured: true,
      status: "playable",
      category: "memory",
      genre: L("Giải đố ghi nhớ", "Memory puzzle"),
      summary: L(
        "Game ghi nhớ 4×4: lật thẻ và ghép đủ 8 cặp ký hiệu với ít lượt nhất.",
        "A 4×4 memory game: flip cards and match all 8 symbol pairs in as few moves as possible."
      ),
      description: L(
        "Signal Pairs chạy hoàn toàn trong trình duyệt bằng mã nguồn tĩnh của trang. Đây là game mẫu duy nhất hiện có thể chơi; không có tài khoản, bảng xếp hạng hay lưu trên máy chủ.",
        "Signal Pairs runs entirely in the browser using the site's static code. It is the only playable sample game right now; there is no account, leaderboard or server-side storage."
      ),
      meta: {
        mode: L("1 người", "1 player"),
        platform: L("Web", "Web"),
        length: L("2–4 phút", "2–4 min")
      }
    },
    {
      id: "community-games",
      title: L("Khu game cộng đồng", "Community games"),
      featured: false,
      status: "planned",
      category: "community",
      genre: L("Đang lên kế hoạch", "Planned"),
      summary: L(
        "Vị trí dự kiến cho game do cộng đồng tải lên và chia sẻ. Chưa có bản chơi hay quy trình duyệt thật.",
        "A planned place for games uploaded and shared by the community. No playable build or real review flow exists yet."
      ),
      description: L(
        "Đây là mục kế hoạch, không phải sản phẩm đang hoạt động. Trang tải lên hiện chỉ mô phỏng quy trình cục bộ và không đăng game.",
        "This is a planned entry, not a live product. The upload page currently simulates a local flow and does not publish games."
      ),
      meta: {
        mode: L("Chưa xác định", "Undecided"),
        platform: L("Web (dự kiến)", "Web (planned)"),
        length: L("Chưa có", "None yet")
      }
    },
    {
      id: "next-game",
      title: L("Ý tưởng game tiếp theo", "Next game idea"),
      featured: false,
      status: "concept",
      category: "experimental",
      genre: L("Ý tưởng", "Concept"),
      summary: L(
        "Chỗ trống cho ý tưởng game kế tiếp. Chưa có tên, thể loại hay lịch phát hành.",
        "An open slot for the next game idea. No name, genre or release date yet."
      ),
      description: L(
        "Mục này minh hoạ trạng thái ý tưởng trong thư viện. Nội dung sẽ được cập nhật khi có dự án thật.",
        "This entry illustrates the concept state in the library. It will be updated when a real project exists."
      ),
      meta: {
        mode: L("Chưa xác định", "Undecided"),
        platform: L("Chưa xác định", "Undecided"),
        length: L("Chưa có", "None yet")
      }
    }
  ];

  const projectCategories = {
    software: L("Phần mềm", "Software"),
    web: L("Web", "Web"),
    platform: L("Nền tảng", "Platform")
  };

  const projects = [
    {
      id: "corevault",
      title: "CoreVault",
      featured: true,
      status: "development",
      category: "software",
      summary: L(
        "Dự án phần mềm cá nhân đang trong quá trình phát triển. Chưa có bản phát hành công khai.",
        "A personal software project in development. There is no public release yet."
      ),
      description: L(
        "CoreVault là dự án phần mềm cá nhân do NinhChimTo phát triển. Trang Đám Này hiện chỉ ghi nhận tên dự án và trạng thái đang phát triển; chưa công bố tính năng chi tiết hay liên kết tải.",
        "CoreVault is a personal software project by NinhChimTo. The Đám Này site currently records only the project name and its in-development status; no detailed features or download link have been announced."
      ),
      role: L("Dự án cá nhân", "Personal project"),
      platform: L("Phần mềm", "Software"),
      owner: "NinhChimTo",
      link: null,
      current: [
        L("Tên dự án và mô tả ngắn đã có trên trang Đám Này.", "Project name and short description already present on the Đám Này site.")
      ],
      planned: [
        L("Chưa có bản phát hành, danh sách tính năng hay liên kết tải công khai.", "No release, feature list or public download link yet."),
        L("Chi tiết sẽ được cập nhật khi có thông tin chính thức.", "Details will be added when official information is ready.")
      ],
      preview: "corevault"
    },
    {
      id: "damnay-web",
      title: L("Website Đám Này", "Đám Này website"),
      featured: false,
      status: "live",
      category: "web",
      summary: L(
        "Chính trang web này: trang tĩnh song ngữ gom thông tin, dự án và liên kết cộng đồng.",
        "This website itself: a bilingual static site for ecosystem info, projects and community links."
      ),
      description: L(
        "Website Đám Này là trang tĩnh viết bằng HTML, CSS và JavaScript, không cần máy chủ ứng dụng. Bản mẫu hiện tại bổ sung giao diện cho năm khu vực hệ sinh thái: Game, AI, Cộng đồng, Dự án và Cập nhật.",
        "The Đám Này website is a static site built with HTML, CSS and JavaScript, with no application server. The current prototype adds interfaces for the five ecosystem areas: Games, AI, Community, Projects and Updates."
      ),
      role: L("Thiết kế & phát triển", "Design & development"),
      platform: L("Web tĩnh", "Static web"),
      owner: "NinhChimTo",
      link: "https://github.com/Remsesd/Web",
      linkLabel: "github.com/Remsesd/Web",
      current: [
        L("Trang tổng quan giới thiệu hệ sinh thái và năm khu vực.", "An overview page introducing the ecosystem and its five areas."),
        L("Giao diện tiếng Việt và English, lưu lựa chọn ngôn ngữ trên thiết bị.", "Vietnamese and English interfaces, with the language choice stored on the device."),
        L("Các bản mẫu cục bộ cho Game, AI, Cộng đồng, Dự án và Cập nhật.", "Local prototypes for Games, AI, Community, Projects and Updates.")
      ],
      planned: [
        L("Các tính năng cần máy chủ như tài khoản, đăng bài thật hay AI thật chưa được triển khai.", "Server-backed features such as accounts, real posts or a real AI model are not implemented.")
      ],
      preview: "website"
    },
    {
      id: "ecosystem-platform",
      title: L("Nền tảng Đám Này", "Đám Này platform"),
      featured: false,
      status: "concept",
      category: "platform",
      summary: L(
        "Định hướng một nền tảng chung cho Game, AI, Cộng đồng, Dự án và Cập nhật. Mới ở mức ý tưởng.",
        "The direction for one shared platform across Games, AI, Community, Projects and Updates. Still a concept."
      ),
      description: L(
        "Đây là định hướng sản phẩm dài hạn, không phải sản phẩm đang hoạt động. Bản mẫu hiện tại chỉ gồm giao diện tĩnh và dữ liệu cục bộ trên trình duyệt; chưa có tài khoản, đồng bộ hay dịch vụ phía máy chủ.",
        "This is a long-term product direction, not a live product. The current prototype only contains static interfaces and local browser data; there are no accounts, sync or server-side services."
      ),
      role: L("Định hướng sản phẩm", "Product direction"),
      platform: L("Nền tảng web", "Web platform"),
      owner: "NinhChimTo",
      link: null,
      current: [
        L("Định hướng năm khu vực: Game, AI, Cộng đồng, Dự án và Cập nhật.", "A five-area direction: Games, AI, Community, Projects and Updates.")
      ],
      planned: [
        L("Tài khoản, đồng bộ giữa thiết bị và sản phẩm thật chưa được xây dựng.", "Accounts, cross-device sync and real products have not been built.")
      ],
      preview: "platform"
    }
  ];

  const updateCategories = {
    product: L("Sản phẩm", "Product"),
    engineering: L("Kỹ thuật", "Engineering"),
    design: L("Thiết kế", "Design")
  };

  /* All entries are sample content, not real release history. Dates are sample dates. */
  const updates = [
    {
      id: "sample-ecosystem-preview",
      category: "product",
      date: "2026-12-27",
      sample: true,
      title: L("Bản xem trước hệ sinh thái Đám Này", "Đám Này ecosystem preview"),
      summary: L(
        "Bản mẫu giao diện gom năm khu vực vào một khung điều hướng chung, kèm dữ liệu cục bộ để thử tương tác.",
        "An interface prototype brings the five areas into one navigation shell, with local data for trying interactions."
      ),
      body: [
        L(
          "Đây là mục nội dung mẫu. Nội dung mô tả bản mẫu giao diện hiện tại: trang tổng quan, thanh điều hướng theo khu vực và các màn hình Game, AI, Cộng đồng, Dự án, Cập nhật.",
          "This is sample content. It describes the current interface prototype: an overview page, area navigation and screens for Games, AI, Community, Projects and Updates."
        ),
        L(
          "Bản mẫu không có máy chủ, không có tài khoản và không gọi API AI. Mọi dữ liệu thử nghiệm nằm trong localStorage và có thể đặt lại bất cứ lúc nào.",
          "The prototype has no server, no accounts and makes no AI API calls. All trial data lives in localStorage and can be reset at any time."
        )
      ]
    },
    {
      id: "sample-signal-pairs",
      category: "design",
      date: "2026-12-20",
      sample: true,
      title: L("Game mẫu Signal Pairs", "Signal Pairs sample game"),
      summary: L(
        "Một game ghi nhớ nhỏ chạy hoàn toàn trong trình duyệt, dùng để minh hoạ trải nghiệm chơi game trong hệ sinh thái.",
        "A small memory game running entirely in the browser, used to illustrate a playable game experience in the ecosystem."
      ),
      body: [
        L(
          "Đây là mục nội dung mẫu. Signal Pairs là game mẫu chơi được duy nhất trong khu Game: lật thẻ, ghép 8 cặp ký hiệu và theo dõi số lượt, thời gian cùng kỷ lục trên thiết bị.",
          "This is sample content. Signal Pairs is the only playable sample game in the Games area: flip cards, match 8 symbol pairs and track moves, time and a device-local best score."
        ),
        L(
          "Game không có âm thanh, không có bảng xếp hạng trực tuyến và không lưu dữ liệu lên máy chủ.",
          "The game has no audio, no online leaderboard and stores nothing on a server."
        )
      ]
    },
    {
      id: "sample-local-community",
      category: "engineering",
      date: "2026-12-12",
      sample: true,
      title: L("Cộng đồng lưu cục bộ", "Locally stored community"),
      summary: L(
        "Bài viết, lượt thích, đánh dấu và bình luận trong bản mẫu được lưu bằng localStorage trên thiết bị.",
        "Posts, likes, bookmarks and comments in the prototype are stored with localStorage on the device."
      ),
      body: [
        L(
          "Đây là mục nội dung mẫu. Bảng tin Cộng đồng cho phép tạo bài, thích, đánh dấu và bình luận để thử luồng tương tác. Tất cả thay đổi chỉ nằm trong trình duyệt hiện tại.",
          "This is sample content. The Community feed lets you create posts, like, bookmark and comment to try the interaction flow. All changes stay in the current browser."
        ),
        L(
          "Không có đồng bộ giữa các thiết bị và không ai khác nhìn thấy nội dung bạn tạo. Nút đặt lại dữ liệu mẫu sẽ xoá các thay đổi này.",
          "There is no cross-device sync and nobody else can see what you create. The reset demo data action clears these changes."
        )
      ]
    },
    {
      id: "sample-mock-chat",
      category: "engineering",
      date: "2026-12-05",
      sample: true,
      title: L("Trò chuyện AI mô phỏng", "Simulated AI chat"),
      summary: L(
        "Giao diện trò chuyện dùng phản hồi theo quy tắc so khớp từ khoá, không gọi API hay mô hình AI thật.",
        "The chat interface replies using keyword-matching rules. It does not call an AI API or model."
      ),
      body: [
        L(
          "Đây là mục nội dung mẫu. Khu AI minh hoạ luồng trò chuyện: danh sách hội thoại, tin nhắn, trạng thái đang soạn và thao tác sao chép. Câu trả lời được tạo hoàn toàn cục bộ.",
          "This is sample content. The AI area illustrates a chat flow: conversation list, messages, a typing state and copy action. Replies are generated entirely locally."
        ),
        L(
          "Trang này ghi rõ là bản mô phỏng để tránh hiểu nhầm rằng đã có mô hình AI thật được kết nối.",
          "The page clearly labels the simulation so it is not mistaken for a connected real AI model."
        )
      ]
    }
  ];

  const seedCommunityPosts = [
    {
      id: "seed-welcome",
      seed: true,
      authorRole: "sample",
      category: "discussion",
      createdAt: "2026-12-22T09:00:00.000Z",
      title: L("Chào mừng tới bảng tin mẫu", "Welcome to the sample feed"),
      body: L(
        "Đây là dữ liệu mẫu để thử đăng bài, thích, đánh dấu và bình luận. Mọi thay đổi chỉ được lưu trên trình duyệt của bạn.",
        "This is sample data for trying posts, likes, bookmarks and comments. Every change is stored only in your browser."
      ),
      likes: 5,
      liked: false,
      bookmarked: false,
      comments: [
        {
          id: "seed-comment-1",
          authorRole: "sample",
          createdAt: "2026-12-22T10:15:00.000Z",
          text: L(
            "Bài viết này không được đồng bộ với người khác hay thiết bị khác.",
            "This post is not synced with other people or other devices."
          )
        }
      ]
    },
    {
      id: "seed-question",
      seed: true,
      authorRole: "sample",
      category: "question",
      createdAt: "2026-12-19T14:30:00.000Z",
      title: L("Bạn muốn thấy gì ở Đám Này trước?", "What would you like to see first in Đám Này?"),
      body: L(
        "Bảng tin này là bản mẫu. Hãy thử tạo bài viết hoặc bình luận để trải nghiệm luồng tương tác cục bộ.",
        "This feed is a prototype. Try creating a post or leaving a comment to experience the local interaction flow."
      ),
      likes: 3,
      liked: false,
      bookmarked: false,
      comments: []
    },
    {
      id: "seed-showcase",
      seed: true,
      authorRole: "sample",
      category: "showcase",
      createdAt: "2026-12-16T08:20:00.000Z",
      title: L("Signal Pairs — game mẫu chơi được", "Signal Pairs — playable sample game"),
      body: L(
        "Game ghi nhớ 4×4 nằm trong khu Game. Đây là game mẫu duy nhất hiện có thể chơi; các vị trí khác chỉ là kế hoạch.",
        "The 4×4 memory game lives in the Games area. It is the only playable sample for now; the other slots are plans."
      ),
      likes: 8,
      liked: false,
      bookmarked: false,
      comments: [
        {
          id: "seed-comment-2",
          authorRole: "sample",
          createdAt: "2026-12-16T09:05:00.000Z",
          text: L(
            "Bạn có thể mở game từ thanh điều hướng của khu Game.",
            "You can open the game from the Games navigation."
          )
        }
      ]
    },
    {
      id: "seed-feedback",
      seed: true,
      authorRole: "sample",
      category: "feedback",
      createdAt: "2026-12-12T11:00:00.000Z",
      title: L("Góp ý cho bản mẫu giao diện", "Feedback on the interface prototype"),
      body: L(
        "Thử ghi lại điều bạn muốn thay đổi ở bản mẫu này. Góp ý chỉ nằm trên thiết bị của bạn và không gửi đi đâu.",
        "Try noting what you would change in this prototype. Feedback stays on your device and is not sent anywhere."
      ),
      likes: 2,
      liked: false,
      bookmarked: false,
      comments: []
    }
  ];

  // Specific topics come before the generic "about" rule so questions like
  // "CoreVault là gì?" route to projects instead of the ecosystem overview.
  const aiRules = [
    { id: "greet", re: /\b(xin chao|chao ban|chao|hello|hi|hey)\b/ },
    { id: "thanks", re: /\b(cam on|thanks|thank you|tks)\b/ },
    { id: "projects", re: /\b(corevault|du an|project|website|web|nen tang|platform)\b/ },
    { id: "games", re: /\b(game|tro choi|signal|choi|play|choi duoc)\b/ },
    { id: "ai", re: /\b(ai|mo phong|simulat|prototype|hoat dong|api|model|ban mau|cau tra loi)\b/ },
    { id: "community", re: /\b(cong dong|community|dang bai|post|binh luan|comment|discord)\b/ },
    { id: "updates", re: /\b(cap nhat|update|changelog|tin moi|release|phat hanh)\b/ },
    { id: "about", re: /\b(dam nay|he sinh thai|ecosystem|la gi|what is|gioi thieu)\b/ }
  ];

  const aiReplies = {
    greet: L(
      "Xin chào! Mình là bản mô phỏng cục bộ của Đám Này. Bạn có thể hỏi về hệ sinh thái, game mẫu, dự án hoặc cách bản mẫu này hoạt động.",
      "Hello! I am the local Đám Này simulation. You can ask about the ecosystem, the sample game, projects or how this prototype works."
    ),
    thanks: L(
      "Không có gì! Lưu ý rằng câu trả lời này được tạo bằng quy tắc cục bộ, không phải từ mô hình AI thật.\n\nNếu muốn thử tiếp, bạn có thể hỏi về **game mẫu**, **dự án** hoặc **cách bản mô phỏng hoạt động**.",
      "You're welcome! Remember this reply comes from local rules, not a real AI model.\n\nIf you want to keep exploring, ask about the **sample game**, **projects** or **how the simulation works**."
    ),
    about: L(
      "Đám Này là hệ sinh thái công nghệ độc lập đang được NinhChimTo xây dựng, gồm năm khu vực: Game, AI, Cộng đồng, Dự án và Cập nhật. Một số phần đã có bản mẫu cục bộ; phần còn lại mới ở mức kế hoạch.\n\n**Năm khu vực chính**\n\n- **Game** — Signal Pairs, chơi ngay trong trình duyệt\n- **AI** — trang trò chuyện riêng và Xưởng ảnh & video\n- **Cộng đồng** — bảng tin, meme, âm thanh, video kỉ niệm\n- **Dự án** — CoreVault và website này\n- **Cập nhật** — dòng thời gian minh hoạ\n\n> Mọi dữ liệu mẫu chỉ nằm trong trình duyệt của bạn, không gửi đi đâu.",
      "Đám Này is an independent technology ecosystem being built by NinhChimTo across five areas: Games, AI, Community, Projects and Updates. Some parts exist as local prototypes; the rest is still planned.\n\n**The five main areas**\n\n- **Games** — Signal Pairs, playable right in the browser\n- **AI** — a dedicated chat page and the Image & video studio\n- **Community** — feed, memes, audio and memory videos\n- **Projects** — CoreVault and this website\n- **Updates** — an illustrative timeline\n\n> All sample data stays in your browser and is never sent anywhere."
    ),
    games: L(
      "Hiện có một game mẫu chơi được là Signal Pairs — game ghi nhớ 4×4 chạy hoàn toàn trong trình duyệt. Khu Game cũng có trang tải lên mô phỏng, nhưng không tệp nào được đăng hay thực thi.\n\n**Cách chơi**\n\n1. Lật hai thẻ để tìm cặp biểu tượng giống nhau.\n2. Ghép đủ 8 cặp với ít lượt lật nhất.\n3. Thành tích tốt nhất được lưu trên thiết bị này.\n\nTrò chơi không có bảng xếp hạng hay lưu trữ phía máy chủ.",
      "There is one playable sample game, Signal Pairs — a 4×4 memory game running entirely in the browser. The Games area also has a simulated upload page, but no file is published or executed.\n\n**How to play**\n\n1. Flip two cards to find a matching pair of symbols.\n2. Match all 8 pairs in as few moves as possible.\n3. Your best result is saved on this device.\n\nThere is no leaderboard or server-side storage."
    ),
    ai: L(
      "Phần trò chuyện là bản mô phỏng: tin nhắn của bạn được so khớp với bộ quy tắc từ khoá cố định, không gọi API và lịch sử chỉ lưu trong localStorage trên thiết bị này. Riêng Xưởng ảnh & video thì gọi API thật bằng API key do bạn nhập; key chỉ được gửi tới API đó.\n\n**Trang AI hiện có gì**\n\n- Lịch sử hội thoại có tìm kiếm, ghim, đổi tên và xoá\n- Chọn model mô phỏng, dừng phản hồi và tạo lại câu trả lời\n- Đính kèm tệp (chỉ ghi tên, không tải lên) và xuất hội thoại `.md`\n- Markdown có khối code và nút sao chép\n\n```js\n// Adapter backend dự kiến — hiện chưa được gọi\nasync function send(messages) {\n  const res = await fetch(\"/api/chat\", {\n    method: \"POST\",\n    headers: { \"Content-Type\": \"application/json\" },\n    body: JSON.stringify({ messages })\n  });\n  return res.json();\n}\n```",
      "The chat is a simulation: your message is matched against fixed keyword rules, no API is called and history stays in localStorage on this device. The Image & video studio, however, calls a real API with the API key you enter; the key is sent only to that API.\n\n**What the AI page includes**\n\n- Conversation history with search, pin, rename and delete\n- A simulated model picker, stop reply and regenerate answer\n- File attachments (name only, nothing uploaded) and `.md` export\n- Markdown with code blocks and copy buttons\n\n```js\n// Planned backend adapter — not called yet\nasync function send(messages) {\n  const res = await fetch(\"/api/chat\", {\n    method: \"POST\",\n    headers: { \"Content-Type\": \"application/json\" },\n    body: JSON.stringify({ messages })\n  });\n  return res.json();\n}\n```"
    ),
    projects: L(
      "Hai dự án được ghi nhận là CoreVault (đang phát triển, chưa có bản phát hành công khai) và chính website Đám Này (đang hoạt động). Nền tảng Đám Này mới là định hướng ở mức ý tưởng.\n\n| Dự án | Trạng thái | Ghi chú |\n| --- | --- | --- |\n| CoreVault | Đang phát triển | Chưa phát hành công khai |\n| Website Đám Này | Đang hoạt động | Trang tĩnh, dữ liệu cục bộ |\n| Nền tảng Đám Này | Ý tưởng | Định hướng chung |",
      "Two projects are recorded: CoreVault (in development, no public release yet) and this Đám Này website (live). The Đám Này platform is still a concept direction.\n\n| Project | Status | Notes |\n| --- | --- | --- |\n| CoreVault | In development | No public release yet |\n| Đám Này website | Live | Static site, local data |\n| Đám Này platform | Concept | Shared direction |"
    ),
    community: L(
      "Khu Cộng đồng là bảng tin mẫu lưu cục bộ: bạn có thể tạo bài, thích, đánh dấu và bình luận, nhưng nội dung không được đồng bộ hay hiển thị với người khác. Cộng đồng thật hiện trao đổi qua Discord.\n\n- **Bảng tin** — đăng bài và bình luận mẫu\n- **Meme / Âm thanh / Video** — thư viện lưu trên thiết bị\n- **Discord** — nơi cả nhóm trao đổi thật sự",
      "The Community area is a locally stored sample feed: you can create posts, like, bookmark and comment, but nothing is synced or shown to others. The real community currently talks on Discord.\n\n- **Feed** — sample posts and comments\n- **Memes / Audio / Videos** — a library stored on this device\n- **Discord** — where the group actually talks"
    ),
    updates: L(
      "Tất cả mục trong khu Cập nhật đều được đánh dấu là nội dung mẫu và không phải lịch sử phát hành thật. Chúng chỉ minh hoạ cách dòng thời gian sẽ hiển thị.\n\nMỗi mục có nhãn loại, ngày và mô tả ngắn; không có mục nào tương ứng với một bản phát hành có thật.",
      "Every entry in Updates is labelled sample content and is not a real release history. They only illustrate how the timeline will look.\n\nEach entry has a category label, a date and a short description; none of them corresponds to a real release."
    ),
    fallback: L(
      "Mình là bản mô phỏng cục bộ nên chỉ trả lời được vài chủ đề về Đám Này: hệ sinh thái, game mẫu, dự án, cộng đồng, cập nhật và cách bản mẫu này hoạt động. Bạn thử hỏi một trong các chủ đề đó nhé.\n\nGợi ý nhanh: _Đám Này là gì?_ · _Có game nào chơi được không?_ · _Có những dự án nào?_",
      "I am a local simulation and only answer a few topics about Đám Này: the ecosystem, the sample game, projects, community, updates and how this prototype works. Try asking about one of those.\n\nQuick prompts: _What is Đám Này?_ · _Is there a game I can play?_ · _What projects are there?_"
    )
  };

  const aiRuleLinks = {
    about: [{ href: "#/projects", labelKey: "areas.projects" }],
    games: [{ href: "#/games/signal-pairs", labelKey: "games.play" }],
    ai: [{ href: "#/ai/tools", labelKey: "sub.ai.tools" }],
    projects: [{ href: "#/projects", labelKey: "sub.projects.all" }],
    community: [{ href: "#/community", labelKey: "areas.community" }],
    updates: [{ href: "#/updates", labelKey: "areas.updates" }]
  };

  DN.content = {
    areas,
    games,
    gameCategories,
    projects,
    projectCategories,
    updates,
    updateCategories,
    seedCommunityPosts,
    aiRules,
    aiReplies,
    aiRuleLinks
  };
  DN.L = L;
})();
