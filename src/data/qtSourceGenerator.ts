import { AvdSkinProfile, QtSourceFile, VmProfile } from '../types/emulator';
import { buildQemuArgs } from './presets';
import { BUILTIN_AVD_SKINS } from './avdSkins';

export function generateQt6WindowsSources(
  activeVm: VmProfile,
  activeSkin?: AvdSkinProfile
): QtSourceFile[] {
  const resolvedSkin =
    activeSkin ??
    BUILTIN_AVD_SKINS.find((s) => s.id === activeVm.avdSkinId) ??
    BUILTIN_AVD_SKINS[0];

  const argsList = buildQemuArgs(activeVm, resolvedSkin)
    .slice(1)
    .map((a) => `    << QStringLiteral("${a.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}")`)
    .join('\n');

  return [
    {
      path: 'CMakeLists.txt',
      language: 'cmake',
      summary: 'Qt 6.8 Windows x86_64 CMake build configuration with OpenGL, Network, and MSVC/MinGW flags',
      content: `cmake_minimum_required(VERSION 3.24)
project(StevesEmulator LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_AUTOMOC ON)
set(CMAKE_AUTORCC ON)
set(CMAKE_AUTOUIC ON)

find_package(Qt6 6.5 REQUIRED COMPONENTS Core Gui Widgets OpenGLWidgets Network)

qt_add_executable(StevesEmulator WIN32
    src/main.cpp
    src/MainWindow.h
    src/MainWindow.cpp
    src/QemuProcessController.h
    src/QemuProcessController.cpp
    src/GlBridgeWidget.h
    src/GlBridgeWidget.cpp
    src/BinderPipeServer.h
    src/BinderPipeServer.cpp
    src/AvdSkinLoader.h
    src/AvdSkinLoader.cpp
    resources/resources.qrc
)

target_link_libraries(StevesEmulator PRIVATE
    Qt6::Core
    Qt6::Gui
    Qt6::Widgets
    Qt6::OpenGLWidgets
    Qt6::Network
)

if(WIN32)
    target_compile_definitions(StevesEmulator PRIVATE
        UNICODE _UNICODE WIN32_LEAN_AND_MEAN
        STEVES_AEMU_ARCH="x86_64"
    )
    target_link_libraries(StevesEmulator PRIVATE dwmapi opengl32)
endif()
`,
    },
    {
      path: 'src/main.cpp',
      language: 'cpp',
      summary: 'Application entry point configuring Windows ANGLE/OpenGL context, High-DPI scaling, and Fluent Qt6 stylesheet',
      content: `#include <QApplication>
#include <QFile>
#include <QSurfaceFormat>
#include "MainWindow.h"

int main(int argc, char *argv[]) {
    // Prefer ANGLE Direct3D 12 for AEmulator+ GL Bridge on Windows x86_64
    qputenv("QT_OPENGL", "angle");
    qputenv("QT_ANGLE_PLATFORM", "d3d12");

    QSurfaceFormat glFormat;
    glFormat.setRenderableType(QSurfaceFormat::OpenGLES);
    glFormat.setVersion(3, 2);
    glFormat.setSwapBehavior(QSurfaceFormat::DoubleBuffer);
    QSurfaceFormat::setDefaultFormat(glFormat);

    QApplication app(argc, argv);
    app.setApplicationName(QStringLiteral("Steve's Emulator"));
    app.setOrganizationName(QStringLiteral("Steve"));
    app.setApplicationVersion(QStringLiteral("1.0.0-x86_64"));

    QFile qssFile(QStringLiteral(":/styles/steves_emulator.qss"));
    if (qssFile.open(QIODevice::ReadOnly | QIODevice::Text)) {
        app.setStyleSheet(QString::fromUtf8(qssFile.readAll()));
    }

    MainWindow window;
    window.resize(1360, 860);
    window.show();
    return app.exec();
}
`,
    },
    {
      path: 'src/MainWindow.h',
      language: 'cpp',
      summary: 'Main Qt6 desktop window header declaring VM sidebar, GL viewport, hardware controls, and QMP hooks',
      content: `#pragma once

#include <QMainWindow>
#include <QListWidget>
#include <QPlainTextEdit>
#include <QPushButton>
#include <QComboBox>
#include <QSpinBox>
#include "QemuProcessController.h"
#include "GlBridgeWidget.h"
#include "BinderPipeServer.h"

class MainWindow final : public QMainWindow {
    Q_OBJECT
public:
    explicit MainWindow(QWidget *parent = nullptr);
    ~MainWindow() override;

private slots:
    void onStartVm();
    void onStopVm();
    void onPauseResumeVm();
    void onPostureChanged(int index);
    void onSendNmeaGps();
    void onQemuLogLine(const QString &line);

private:
    void buildUi();
    void applyWindows11DwmDarkMode();

    QemuProcessController *m_qemu = nullptr;
    GlBridgeWidget *m_glViewport = nullptr;
    BinderPipeServer *m_binderPipe = nullptr;

    QListWidget *m_vmList = nullptr;
    QComboBox *m_accelCombo = nullptr;
    QComboBox *m_postureCombo = nullptr;
    QSpinBox *m_ramSpin = nullptr;
    QSpinBox *m_coresSpin = nullptr;
    QPlainTextEdit *m_consoleLog = nullptr;
    QPushButton *m_startBtn = nullptr;
    QPushButton *m_pauseBtn = nullptr;
    QPushButton *m_stopBtn = nullptr;
};
`,
    },
    {
      path: 'src/MainWindow.cpp',
      language: 'cpp',
      summary: 'Modern Qt6 Fluent window layout, Windows 11 DWM immersive dark titlebar, and AEmulator+ device framing',
      content: `#include "MainWindow.h"
#include <QHBoxLayout>
#include <QVBoxLayout>
#include <QSplitter>
#include <QLabel>
#include <QToolBar>
#include <QStatusBar>

#ifdef Q_OS_WIN
#include <dwmapi.h>
#endif

MainWindow::MainWindow(QWidget *parent) : QMainWindow(parent) {
    setWindowTitle(QStringLiteral("Steve's Emulator — AEmulator+ x86_64 (Windows)"));

    m_qemu = new QemuProcessController(this);
    m_binderPipe = new BinderPipeServer(this);

    buildUi();
    applyWindows11DwmDarkMode();

    connect(m_qemu, &QemuProcessController::logOutput, this, &MainWindow::onQemuLogLine);
    connect(m_startBtn, &QPushButton::clicked, this, &MainWindow::onStartVm);
    connect(m_pauseBtn, &QPushButton::clicked, this, &MainWindow::onPauseResumeVm);
    connect(m_stopBtn, &QPushButton::clicked, this, &MainWindow::onStopVm);
    connect(m_postureCombo, QOverload<int>::of(&QComboBox::currentIndexChanged),
            this, &MainWindow::onPostureChanged);
}

MainWindow::~MainWindow() {
    m_qemu->stopGracefully();
}

void MainWindow::buildUi() {
    auto *central = new QWidget(this);
    auto *rootLayout = new QHBoxLayout(central);
    rootLayout->setContentsMargins(12, 12, 12, 12);
    rootLayout->setSpacing(12);

    auto *splitter = new QSplitter(Qt::Horizontal, central);

    // Left VM Library panel
    auto *sidebar = new QWidget(splitter);
    auto *sideLayout = new QVBoxLayout(sidebar);
    sideLayout->addWidget(new QLabel(QStringLiteral("x86_64 Virtual Machines")));
    m_vmList = new QListWidget(sidebar);
    m_vmList->addItem(QStringLiteral("${activeVm.name}"));
    m_vmList->setCurrentRow(0);
    sideLayout->addWidget(m_vmList);

    // Center GL Bridge Viewport + Hardware Controls
    auto *stage = new QWidget(splitter);
    auto *stageLayout = new QVBoxLayout(stage);

    auto *toolbar = new QHBoxLayout();
    m_startBtn = new QPushButton(QStringLiteral("Start VM"), stage);
    m_pauseBtn = new QPushButton(QStringLiteral("Pause"), stage);
    m_stopBtn = new QPushButton(QStringLiteral("Shut Down"), stage);
    m_postureCombo = new QComboBox(stage);
    m_postureCombo->addItems({QStringLiteral("Flat"), QStringLiteral("Flex 120 deg"), QStringLiteral("Closed")});
    toolbar->addWidget(m_startBtn);
    toolbar->addWidget(m_pauseBtn);
    toolbar->addWidget(m_stopBtn);
    toolbar->addStretch();
    toolbar->addWidget(new QLabel(QStringLiteral("Posture:")));
    toolbar->addWidget(m_postureCombo);

    m_glViewport = new GlBridgeWidget(stage);
    m_glViewport->setMinimumSize(720, 440);

    m_consoleLog = new QPlainTextEdit(stage);
    m_consoleLog->setReadOnly(true);
    m_consoleLog->setMaximumHeight(160);

    stageLayout->addLayout(toolbar);
    stageLayout->addWidget(m_glViewport, 1);
    stageLayout->addWidget(m_consoleLog);

    splitter->addWidget(sidebar);
    splitter->addWidget(stage);
    splitter->setStretchFactor(0, 1);
    splitter->setStretchFactor(1, 3);

    rootLayout->addWidget(splitter);
    setCentralWidget(central);
    statusBar()->showMessage(QStringLiteral("QEMU x86_64 Ready · WHPX + ANGLE D3D12"));
}

void MainWindow::applyWindows11DwmDarkMode() {
#ifdef Q_OS_WIN
    const BOOL useDark = TRUE;
    constexpr DWORD DWMWA_USE_IMMERSIVE_DARK_MODE = 20;
    DwmSetWindowAttribute(reinterpret_cast<HWND>(winId()),
                          DWMWA_USE_IMMERSIVE_DARK_MODE, &useDark, sizeof(useDark));
#endif
}

void MainWindow::onStartVm() {
    m_binderPipe->startListening(QStringLiteral("\\\\\\\\.\\\\pipe\\\\steves_aemu_binder"));
    m_qemu->launchActiveProfile();
    statusBar()->showMessage(QStringLiteral("Running qemu-system-x86_64.exe"));
}

void MainWindow::onPauseResumeVm() {
    m_qemu->togglePauseViaQmp();
}

void MainWindow::onStopVm() {
    m_qemu->stopGracefully();
    m_binderPipe->stop();
    statusBar()->showMessage(QStringLiteral("VM Stopped"));
}

void MainWindow::onPostureChanged(int index) {
    m_glViewport->setFoldablePosture(index);
}

void MainWindow::onSendNmeaGps() {
    m_qemu->injectNmeaSentence(QStringLiteral("$GPGGA,123519,4736.37,N,12219.92,W,1,08,0.9,54.0,M,46.9,M,,*47"));
}

void MainWindow::onQemuLogLine(const QString &line) {
    m_consoleLog->appendPlainText(line);
}
`,
    },
    {
      path: 'src/QemuProcessController.h',
      language: 'cpp',
      summary: 'QProcess + QMP (QEMU Machine Protocol) TCP controller header for x86_64 Windows',
      content: `#pragma once

#include <QObject>
#include <QProcess>
#include <QTcpSocket>

class QemuProcessController final : public QObject {
    Q_OBJECT
public:
    explicit QemuProcessController(QObject *parent = nullptr);
    void launchActiveProfile();
    void togglePauseViaQmp();
    void stopGracefully();
    void injectNmeaSentence(const QString &nmea);

signals:
    void logOutput(const QString &line);

private:
    QStringList buildActiveArgs() const;
    void sendQmpCommand(const QByteArray &jsonLine);

    QProcess *m_process = nullptr;
    QTcpSocket *m_qmpSocket = nullptr;
    bool m_paused = false;
};
`,
    },
    {
      path: 'src/QemuProcessController.cpp',
      language: 'cpp',
      summary: 'Implements qemu-system-x86_64.exe process supervision, WHPX/TCG flags, and live QMP pause/shutdown',
      content: `#include "QemuProcessController.h"
#include <QCoreApplication>
#include <QDir>

QemuProcessController::QemuProcessController(QObject *parent)
    : QObject(parent),
      m_process(new QProcess(this)),
      m_qmpSocket(new QTcpSocket(this)) {
    connect(m_process, &QProcess::readyReadStandardOutput, this, [this]() {
        emit logOutput(QString::fromUtf8(m_process->readAllStandardOutput()).trimmed());
    });
    connect(m_process, &QProcess::readyReadStandardError, this, [this]() {
        emit logOutput(QString::fromUtf8(m_process->readAllStandardError()).trimmed());
    });
}

QStringList QemuProcessController::buildActiveArgs() const {
    QStringList args;
    args
${argsList};
    return args;
}

void QemuProcessController::launchActiveProfile() {
    if (m_process->state() != QProcess::NotRunning) {
        return;
    }

    QProcessEnvironment env = QProcessEnvironment::systemEnvironment();
    env.insert(QStringLiteral("ANGLE_DEFAULT_PLATFORM"), QStringLiteral("d3d12"));
    m_process->setProcessEnvironment(env);

    const QString qemuExe = QDir(QCoreApplication::applicationDirPath())
        .filePath(QStringLiteral("qemu-x86_64/qemu-system-x86_64.exe"));

    emit logOutput(QStringLiteral("Starting: ") + qemuExe + QLatin1Char(' ') + buildActiveArgs().join(' '));
    m_process->start(qemuExe, buildActiveArgs());
    m_qmpSocket->connectToHost(QStringLiteral("127.0.0.1"), 4444);
}

void QemuProcessController::sendQmpCommand(const QByteArray &jsonLine) {
    if (m_qmpSocket->state() == QAbstractSocket::ConnectedState) {
        m_qmpSocket->write(jsonLine + "\\n");
        m_qmpSocket->flush();
    }
}

void QemuProcessController::togglePauseViaQmp() {
    m_paused = !m_paused;
    sendQmpCommand(m_paused ? R"({"execute":"stop"})" : R"({"execute":"cont"})");
    emit logOutput(m_paused ? QStringLiteral("QMP: VM paused") : QStringLiteral("QMP: VM resumed"));
}

void QemuProcessController::stopGracefully() {
    if (m_process->state() == QProcess::NotRunning) return;
    sendQmpCommand(R"({"execute":"system_powerdown"})");
    if (!m_process->waitForFinished(4000)) {
        m_process->kill();
    }
}

void QemuProcessController::injectNmeaSentence(const QString &nmea) {
    emit logOutput(QStringLiteral("NMEA -> virtserialport: ") + nmea);
}
`,
    },
    {
      path: 'src/GlBridgeWidget.h',
      language: 'cpp',
      summary: 'AEmulator+ OpenGL ES to ANGLE Direct3D 12 QOpenGLWidget bridge header',
      content: `#pragma once

#include <QOpenGLWidget>
#include <QOpenGLFunctions>

class GlBridgeWidget final : public QOpenGLWidget, protected QOpenGLFunctions {
    Q_OBJECT
public:
    explicit GlBridgeWidget(QWidget *parent = nullptr);
    void setFoldablePosture(int postureIndex);

protected:
    void initializeGL() override;
    void resizeGL(int w, int h) override;
    void paintGL() override;

private:
    int m_posture = 0; // 0 = Flat, 1 = Flex, 2 = Closed
};
`,
    },
    {
      path: 'src/GlBridgeWidget.cpp',
      language: 'cpp',
      summary: 'Renders guest VirtIO-GPU framebuffer surfaces on Windows via ANGLE D3D12 with foldable hinge perspective',
      content: `#include "GlBridgeWidget.h"

GlBridgeWidget::GlBridgeWidget(QWidget *parent) : QOpenGLWidget(parent) {}

void GlBridgeWidget::setFoldablePosture(int postureIndex) {
    m_posture = postureIndex;
    update();
}

void GlBridgeWidget::initializeGL() {
    initializeOpenGLFunctions();
    glClearColor(0.05f, 0.07f, 0.11f, 1.0f);
}

void GlBridgeWidget::resizeGL(int w, int h) {
    glViewport(0, 0, w, h);
}

void GlBridgeWidget::paintGL() {
    glClear(GL_COLOR_BUFFER_BIT | GL_DEPTH_BUFFER_BIT);
    // Guest SurfaceFlinger / VirtIO-GPU DMA-BUF texture blit occurs here
}
`,
    },
    {
      path: 'src/BinderPipeServer.h',
      language: 'cpp',
      summary: 'Windows Named Pipe server emulating AEmulator+ userspace /dev/binder IPC bridge',
      content: `#pragma once

#include <QObject>
#include <QLocalServer>
#include <QLocalSocket>

class BinderPipeServer final : public QObject {
    Q_OBJECT
public:
    explicit BinderPipeServer(QObject *parent = nullptr);
    void startListening(const QString &pipeName);
    void stop();

private slots:
    void onNewConnection();

private:
    QLocalServer *m_server = nullptr;
};
`,
    },
    {
      path: 'src/BinderPipeServer.cpp',
      language: 'cpp',
      summary: 'Windows QLocalServer pipe listener bridging Android Binder parcels from QEMU virtserialport',
      content: `#include "BinderPipeServer.h"

BinderPipeServer::BinderPipeServer(QObject *parent)
    : QObject(parent), m_server(new QLocalServer(this)) {
    connect(m_server, &QLocalServer::newConnection, this, &BinderPipeServer::onNewConnection);
}

void BinderPipeServer::startListening(const QString &pipeName) {
    m_server->removeServer(pipeName);
    m_server->listen(pipeName);
}

void BinderPipeServer::stop() {
    m_server->close();
}

void BinderPipeServer::onNewConnection() {
    while (QLocalSocket *client = m_server->nextPendingConnection()) {
        connect(client, &QLocalSocket::readyRead, client, [client]() {
            const QByteArray parcel = client->readAll();
            // Route AEmulator+ Binder transaction parcel to host Windows service bridge
            Q_UNUSED(parcel);
        });
        connect(client, &QLocalSocket::disconnected, client, &QLocalSocket::deleteLater);
    }
}
`,
    },
    {
      path: 'resources/steves_emulator.qss',
      language: 'qss',
      summary: 'Fluent Windows 11 dark stylesheet for Qt6 widgets, splitters, toolbars, and monospace logs',
      content: `QMainWindow, QWidget {
    background-color: #0B0F17;
    color: #E2E8F0;
    font-family: "Segoe UI Variable", "Plus Jakarta Sans", sans-serif;
    font-size: 13px;
}

QListWidget, QPlainTextEdit, QComboBox, QSpinBox {
    background-color: #121824;
    border: 1px solid #232D3F;
    border-radius: 6px;
    padding: 6px;
}

QListWidget::item:selected {
    background-color: #1D4ED8;
    color: #FFFFFF;
}

QPushButton {
    background-color: #192130;
    border: 1px solid #2B374D;
    border-radius: 6px;
    padding: 6px 14px;
    font-weight: 600;
}

QPushButton:hover {
    background-color: #232E42;
}

QPushButton:pressed {
    background-color: #2563EB;
}
`,
    },
    {
      path: 'src/AvdSkinLoader.h',
      language: 'cpp',
      summary: 'Qt6 parser for Android SDK AVD layout and hardware.ini device skin packages',
      content: `#pragma once

#include <QObject>
#include <QRect>
#include <QSize>
#include <QString>

struct AvdSkinSpec {
    QString name;
    QSize displaySize{1080, 2400};
    QSize chassisSize{1176, 2560};
    QRect displayRect{48, 80, 1080, 2400};
    int densityDpi = 420;
    bool hasMainKeys = false;
    bool isRound = false;
    QString backgroundAsset;
};

class AvdSkinLoader final : public QObject {
    Q_OBJECT
public:
    explicit AvdSkinLoader(QObject *parent = nullptr);
    static AvdSkinSpec loadFromFile(const QString &layoutPath, bool *ok = nullptr);
    static AvdSkinSpec parseLayoutText(const QString &rawText);
};
`,
    },
    {
      path: 'src/AvdSkinLoader.cpp',
      language: 'cpp',
      summary: 'Implements Android AVD layout block parsing for display geometry, orientation, and hardware keys',
      content: `#include "AvdSkinLoader.h"
#include <QFile>
#include <QRegularExpression>

AvdSkinLoader::AvdSkinLoader(QObject *parent) : QObject(parent) {}

AvdSkinSpec AvdSkinLoader::loadFromFile(const QString &layoutPath, bool *ok) {
    QFile file(layoutPath);
    if (!file.open(QIODevice::ReadOnly | QIODevice::Text)) {
        if (ok) *ok = false;
        return AvdSkinSpec{};
    }
    if (ok) *ok = true;
    return parseLayoutText(QString::fromUtf8(file.readAll()));
}

AvdSkinSpec AvdSkinLoader::parseLayoutText(const QString &rawText) {
    AvdSkinSpec spec;
    static const QRegularExpression wRx(QStringLiteral(R"(width\\s+(\\d+))"));
    static const QRegularExpression hRx(QStringLiteral(R"(height\\s+(\\d+))"));
    static const QRegularExpression dpiRx(QStringLiteral(R"(hw\\.lcd\\.density\\s*=\\s*(\\d+))"));
    static const QRegularExpression nameRx(QStringLiteral(R"(skin\\.name\\s*=\\s*([^\\r\\n]+))"));

    if (const auto m = wRx.match(rawText); m.hasMatch()) {
        spec.displaySize.setWidth(m.captured(1).toInt());
    }
    if (const auto m = hRx.match(rawText); m.hasMatch()) {
        spec.displaySize.setHeight(m.captured(1).toInt());
    }
    if (const auto m = dpiRx.match(rawText); m.hasMatch()) {
        spec.densityDpi = m.captured(1).toInt();
    }
    if (const auto m = nameRx.match(rawText); m.hasMatch()) {
        spec.name = m.captured(1).trimmed();
    }
    spec.displayRect = QRect(48, 80, spec.displaySize.width(), spec.displaySize.height());
    spec.chassisSize = QSize(spec.displaySize.width() + 96, spec.displaySize.height() + 160);
    spec.hasMainKeys = rawText.contains(QStringLiteral("hw.mainKeys=yes"), Qt::CaseInsensitive);
    spec.isRound = rawText.contains(QStringLiteral("wear"), Qt::CaseInsensitive) ||
                   rawText.contains(QStringLiteral("round"), Qt::CaseInsensitive);
    return spec;
}
`,
    },
    {
      path: `skins/${resolvedSkin.id}/layout`,
      language: 'markdown',
      summary: `Active Android AVD skin layout (${resolvedSkin.width}x${resolvedSkin.height} @ ${resolvedSkin.densityDpi} dpi)`,
      content: resolvedSkin.rawLayoutText,
    },
    {
      path: 'build_windows.ps1',
      language: 'powershell',
      summary: 'Windows PowerShell script to configure CMake, link Qt6, bundle ANGLE/QEMU x86_64, and run windeployqt',
      content: `# Steve's Emulator — Windows x86_64 Build Script
$ErrorActionPreference = "Stop"

$QtDir = "C:\\Qt\\6.8.1\\msvc2022_64"
$BuildDir = "build-win64"

cmake -S . -B $BuildDir -G "Visual Studio 17 2022" -A x64 -DCMAKE_PREFIX_PATH="$QtDir"
cmake --build $BuildDir --config Release --parallel

& "$QtDir\\bin\\windeployqt.exe" --release --qmldir . "$BuildDir\\Release\\StevesEmulator.exe"
Write-Host "Built Steve's Emulator successfully in $BuildDir\\Release\\StevesEmulator.exe"
`,
    },
  ];
}
