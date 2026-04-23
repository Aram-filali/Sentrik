# Sentrik - AI-Powered Customer Feedback Analysis

**Sentrik** is a modern SaaS application designed to transform raw customer feedback into actionable insights. Leveraging advanced Natural Language Processing (NLP), Sentrik automates the categorization and sentiment analysis of customer reviews, allowing teams to focus on strategic product improvements.

---

## 🚀 Key Features

- **Instant Sentiment Analysis**: Detects emotional tone (Positive, Neutral, Negative) using Hugging Face Transformers.
- **Automated Keyword Extraction**: Identifies recurring themes and topics across thousands of reviews.
- **Interactive Dashboard**: Visualizes satisfaction levels and trends through an intuitive interface.
- **Freemium Access**: Anonymous users can test the tool; registered users unlock higher limits and analysis history.
- **Data Import**: Supports bulk analysis via CSV and Excel file uploads.

## 🛠️ Tech Stack

### Backend
- **Framework**: FastAPI (Python)
- **AI/ML**: Transformers (Hugging Face), Pandas
- **Database**: PostgreSQL with SQLAlchemy ORM
- **Migrations**: Alembic

### Frontend
- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Icons**: Lucide React

### Infrastructure
- **Containerization**: Docker & Docker Compose

## 📦 Installation & Setup

### Prerequisites
- Docker & Docker Compose
- Python 3.10+ (for local development)
- Node.js 18+ (for local development)

### Quick Start with Docker
1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/sentrik.git
   cd sentrik
   ```
2. Start the application:
   ```bash
   docker-compose up --build
   ```
3. Access the application:
   - Frontend: `http://localhost:3000`
   - Backend API: `http://localhost:8000`

## 📖 Usage

1. **Upload**: Go to the "Upload" section and drop a CSV/Excel file containing your customer reviews.
2. **Select Column**: Choose which column contains the text to be analyzed.
3. **Analyze**: Click "Start Analysis" and let the AI process the data.
4. **Visualize**: Explore the results on the dashboard, filter by sentiment, and identify top keywords.
5. **Save**: Register an account to save your reports and track performance over time.

---

*Sentrik - Making sense of your customers' voice.*
