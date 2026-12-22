//! Single-writer JSON storage. A broken or unsupported file must never be
//! treated like a fresh install. Keep the lock across atomic replacements.
use crate::model::Journal;
use std::{
    fs::{self, File},
    io::{self, Write},
    path::PathBuf,
};

pub struct Store {
    pub dir: PathBuf,
    _lock: File,
}
impl Store {
    pub fn open() -> io::Result<(Self, Journal)> {
        let dir = directories::ProjectDirs::from("app", "Daybook", "PixelDiary")
            .ok_or_else(|| io::Error::other("No local application folder found."))?
            .data_local_dir()
            .to_path_buf();
        Self::at(dir)
    }
    fn at(dir: PathBuf) -> io::Result<(Self, Journal)> {
        fs::create_dir_all(&dir)?;
        let lock = File::options()
            .read(true)
            .write(true)
            .create(true)
            .truncate(false)
            .open(dir.join("journal.lock"))?;
        lock.try_lock().map_err(|e| {
            io::Error::other(format!(
                "Cannot lock the journal. Close any other Pixel Diary window. {e}"
            ))
        })?;
        let path = dir.join("journal.json");
        let data = match fs::read(&path) {
            Err(e) if e.kind() == io::ErrorKind::NotFound => Journal::default(),
            Err(e) => return Err(e),
            Ok(bytes) => serde_json::from_slice::<Journal>(&bytes)
                .map_err(|e| io::Error::other(format!("Cannot read {}. {e}", path.display())))?,
        };
        if !data.valid() {
            return Err(io::Error::other(format!(
                "Unsupported version or invalid values in {}",
                path.display()
            )));
        }
        Ok((Self { dir, _lock: lock }, data))
    }
    // Write and sync in the same directory, then atomically swap the file.
    // A failed serialization or disk write leaves the previous version intact.
    pub fn save(&self, data: &Journal, backup: bool) -> io::Result<()> {
        if !data.valid() {
            return Err(io::Error::other("Invalid journal data"));
        }
        let mut tmp = tempfile::NamedTempFile::new_in(&self.dir)?;
        tmp.write_all(&serde_json::to_vec_pretty(data)?)?;
        tmp.as_file().sync_all()?;
        if backup {
            let stamp = chrono::Local::now().format("%Y%m%d-%H%M%S-%3f");
            tmp.persist_noclobber(self.dir.join(format!("backup-{stamp}.json")))?;
        } else {
            tmp.persist(self.dir.join("journal.json"))?;
        }
        #[cfg(unix)]
        File::open(&self.dir)?.sync_all()?;
        Ok(())
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn round_trip_lock_and_backup() {
        let dir = tempfile::tempdir().unwrap();
        let open = || Store::at(dir.path().into());
        let (store, _) = open().unwrap();
        assert!(open().is_err());
        let mut j = Journal::sample("2024-02-29".parse().unwrap());
        store.save(&j, false).unwrap();
        j.palette[0] = [1, 2, 3];
        j.labels[1] = "Sing".into();
        store.save(&j, false).unwrap();
        store.save(&j, true).unwrap();
        assert_eq!(fs::read_dir(dir.path()).unwrap().count(), 3);
        drop(store);
        assert_eq!(open().unwrap().1, j);
    }
    #[test]
    fn corrupt_file_is_untouched() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("journal.json");
        fs::write(&path, "{oops").unwrap();
        assert!(Store::at(dir.path().into()).is_err());
        assert_eq!(fs::read_to_string(path).unwrap(), "{oops");
    }
}
