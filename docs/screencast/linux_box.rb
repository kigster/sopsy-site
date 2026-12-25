# frozen_string_literal: true

# Grace's machine: a Linux container named linux-omarchy, for one recording.
#
# Its base is the image of the sopsy repository's Dockerfile (sops, age and
# their plugins, each checked against a pinned checksum). On top go the user
# grace, the released sopsy of the version being recorded, and the stand-in for
# the YubiKey. It gets one folder of the host, the bare repository both people
# push to, and nothing else: no network, no home folder, no Docker socket, no
# keys.
class LinuxBox
  HOSTNAME = "linux-omarchy"
  IMAGE = ENV.fetch("SOPSY_IMAGE", "sopsy:latest")
  TARGETS = {"arm64" => "aarch64-unknown-linux-gnu", "amd64" => "x86_64-unknown-linux-gnu"}.freeze

  # Stops before anything else is done when there is no Docker to run it.
  def self.arch
    output, status = Open3.capture2e("docker", "version", "--format", "{{.Server.Arch}}")
    unless status.success? && TARGETS.key?(output.strip)
      abort("Docker is needed, for Grace's Linux machine, and does not answer:\n#{output.strip}\n" \
        "Start Docker (or OrbStack) and run this again.")
    end
    unless Open3.capture2e("docker", "image", "inspect", IMAGE).last.success?
      abort("The image #{IMAGE} is needed, for Grace's Linux machine. In the sopsy repository:\n" \
        "  docker build -t sopsy - < Dockerfile")
    end
    output.strip
  rescue Errno::ENOENT
    abort("Docker is needed, for Grace's Linux machine, and `docker` is not on PATH.")
  end

  attr_reader :name

  # @param work [String] folder for downloads and builds
  def initialize(work, version:)
    arch = self.class.arch
    @version = version
    @name = "sopsy-screencast-#{Process.pid}"
    @tools = File.join(work, "linux-bin")
    released = File.join(work, "sopsy-linux")
    FileUtils.mkdir_p([@tools, released])
    FileUtils.cp(download_sopsy(version, released, TARGETS.fetch(arch)), File.join(@tools, "sopsy"))
    yubikey = File.join(@tools, "age-plugin-yubikey")
    sh!({"GOOS" => "linux", "GOARCH" => arch, "CGO_ENABLED" => "0"}, "go", "build", "-o", yubikey, ".",
      chdir: File.join(ROOT, "docs/screencast/standins"))
    FileUtils.cp(yubikey, File.join(@tools, "ykman"))
    usb_list(@tools)
  end

  # Starts the container with `origin` mounted at the same path as on the host,
  # and a user grace whose uid is the caller's, so both can write to it.
  def start(take, origin)
    sh!("docker", "run", "--detach", "--rm", "--name", name, "--hostname", HOSTNAME, "--network", "none",
      "--user", "root", "--entrypoint", "sleep", "--volume", "#{File.realpath(origin)}:#{origin}", IMAGE, "900")
    root("useradd", "--uid", Process.uid.to_s, "--non-unique", "--create-home", "--home-dir", "#{take}/grace", "grace")
    sh!("docker", "cp", "#{@tools}/.", "#{name}:#{take}/bin")
    root("mkdir", "#{take}/state")
    root("chown", "grace", "#{take}/state")
    grace(take, "git", "config", "--global", "user.name", "Grace Hopper")
    grace(take, "git", "config", "--global", "user.email", "grace@example.com")
    grace(take, "git", "config", "--global", "safe.directory", "*")
    grace(take, "git", "clone", "-q", origin, "#{take}/grace/demo")
    found = grace(take, "#{take}/bin/sopsy", "--version").split.last
    abort("sopsy in the container is #{found}, not #{@version}") unless found == @version
    puts "Linux (#{HOSTNAME}): sopsy #{found}, the released binary"
  end

  def remove
    Open3.capture2e("docker", "rm", "--force", name)
  end

  private

  def root(*command)
    sh!("docker", "exec", name, *command)
  end

  def grace(take, *command)
    sh!("docker", "exec", "--user", "grace", "--env", "HOME=#{take}/grace", name, *command)
  end
end
